import os
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator
from sqlalchemy import func, inspect, text
from sqlalchemy.orm import Session

from auth import (
    create_access_token,
    get_current_user,
    get_current_verified_user,
    hash_password,
    verify_password,
)
from database import Base, engine, get_db
from email_service import (
    create_password_reset_token,
    create_verification_token,
    hash_verification_token,
    send_password_reset_email,
    send_verification_email,
)
from models import EmailVerificationToken, ListShare, PasswordResetToken, TodoItem, TodoList, User

Base.metadata.create_all(bind=engine)
if "position" not in {column["name"] for column in inspect(engine).get_columns("todo_items")}:
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE todo_items ADD COLUMN position INTEGER NOT NULL DEFAULT 0"))

app = FastAPI(title="TaskFlow To-Do API")

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Full name is required")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    is_verified: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class RegisterResponse(BaseModel):
    message: str
    email: EmailStr


class VerifyEmailResponse(BaseModel):
    message: str
    email: str
    is_verified: bool


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class ResendVerificationResponse(BaseModel):
    message: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirmRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not any(char.isupper() for char in value):
            raise ValueError("Password must include an uppercase letter")
        if not any(char.islower() for char in value):
            raise ValueError("Password must include a lowercase letter")
        if not any(char.isdigit() for char in value):
            raise ValueError("Password must include a number")
        if not any(not char.isalnum() and not char.isspace() for char in value):
            raise ValueError("Password must include a special character")
        return value


class PasswordResetResponse(BaseModel):
    message: str


class ListCreateRequest(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("List name cannot be empty")
        return cleaned


class ListUpdateRequest(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("List name cannot be empty")
        return cleaned


class ListResponse(BaseModel):
    id: int
    name: str
    open_count: int
    total_count: int
    created_at: datetime
    updated_at: datetime
    role: str = "owner"


class ShareCreateRequest(BaseModel):
    email: EmailStr
    role: str = "viewer"

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str) -> str:
        if value not in ("viewer", "editor"):
            raise ValueError("Role must be viewer or editor")
        return value


class ShareUpdateRequest(BaseModel):
    role: str

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str) -> str:
        if value not in ("viewer", "editor"):
            raise ValueError("Role must be viewer or editor")
        return value


class ShareResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str


class ItemCreateRequest(BaseModel):
    title: str
    due_date: Optional[date] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Task title cannot be empty")
        return cleaned


class ItemUpdateRequest(BaseModel):
    title: Optional[str] = None
    is_done: Optional[bool] = None
    due_date: Optional[date] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Task title cannot be empty")
        return cleaned


class ItemReorderRequest(BaseModel):
    item_ids: list[int]


class ItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    is_done: bool
    due_date: Optional[date]
    list_id: int
    created_at: datetime


def get_user_list_or_404(db: Session, list_id: int, user_id: int) -> TodoList:
    todo_list = (
        db.query(TodoList)
        .outerjoin(ListShare, ListShare.list_id == TodoList.id)
        .filter(
            TodoList.id == list_id,
            (TodoList.owner_id == user_id) | (ListShare.user_id == user_id),
        )
        .first()
    )
    if not todo_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")
    return todo_list


def get_list_role(todo_list: TodoList, user_id: int, db: Session) -> str:
    if todo_list.owner_id == user_id:
        return "owner"
    share = db.query(ListShare).filter(ListShare.list_id == todo_list.id, ListShare.user_id == user_id).first()
    return share.role if share else ""


def require_owner(todo_list: TodoList, user_id: int) -> None:
    if todo_list.owner_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the list owner can do this")


def require_editor(todo_list: TodoList, user_id: int, db: Session) -> None:
    role = get_list_role(todo_list, user_id, db)
    if role not in ("owner", "editor"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to edit this list")


def serialize_list(todo_list: TodoList, db: Session, role: str = "owner") -> ListResponse:
    total_count = db.query(func.count(TodoItem.id)).filter(TodoItem.list_id == todo_list.id).scalar() or 0
    open_count = (
        db.query(func.count(TodoItem.id))
        .filter(TodoItem.list_id == todo_list.id, TodoItem.is_done.is_(False))
        .scalar()
        or 0
    )
    return ListResponse(
        id=todo_list.id,
        name=todo_list.name,
        open_count=open_count,
        total_count=total_count,
        created_at=todo_list.created_at,
        updated_at=todo_list.updated_at,
        role=role,
    )


def issue_verification_token(db: Session, user_id: int) -> str:
    raw_token, token_hash, expires_at = create_verification_token()
    token_row = EmailVerificationToken(
        user_id=user_id,
        token_hash=token_hash,
        expires_at=expires_at,
    )
    db.add(token_row)
    db.commit()
    return raw_token


def issue_password_reset_token(db: Session, user_id: int) -> str:
    raw_token, token_hash, expires_at = create_password_reset_token()
    now = datetime.now(timezone.utc)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user_id,
        PasswordResetToken.used_at.is_(None),
    ).update({PasswordResetToken.used_at: now}, synchronize_session=False)
    db.add(PasswordResetToken(user_id=user_id, token_hash=token_hash, expires_at=expires_at))
    db.commit()
    return raw_token


@app.post("/auth/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists",
        )

    user = User(
        full_name=payload.full_name,
        email=normalized_email,
        password_hash=hash_password(payload.password),
        is_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    raw_token = issue_verification_token(db, user.id)
    try:
        await send_verification_email(user.email, user.full_name, raw_token)
    except Exception as exc:
        print(f"[Brevo error] Failed to send verification email to {user.email}: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not send verification email. Please try requesting another email.",
        ) from exc

    return RegisterResponse(
        message="Verification email sent",
        email=user.email,
    )


@app.get("/auth/verify-email", response_model=VerifyEmailResponse)
def verify_email(token: str = Query(..., min_length=10), db: Session = Depends(get_db)):
    token_hash = hash_verification_token(token)
    now = datetime.now(timezone.utc)

    token_row = (
        db.query(EmailVerificationToken)
        .filter(EmailVerificationToken.token_hash == token_hash)
        .first()
    )
    if not token_row:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )

    user = db.query(User).filter(User.id == token_row.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if user.is_verified:
        return VerifyEmailResponse(
            message="Email is already verified. Please proceed to log in.",
            email=user.email,
            is_verified=True,
        )

    expires_at = token_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if token_row.used_at is not None or expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )

    token_row.used_at = now
    user.is_verified = True
    db.commit()

    return VerifyEmailResponse(
        message="Email successfully verified. Please proceed to log in.",
        email=user.email,
        is_verified=True,
    )


@app.post("/auth/resend-verification", response_model=ResendVerificationResponse)
async def resend_verification(
    payload: ResendVerificationRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if user and not user.is_verified:
        raw_token = issue_verification_token(db, user.id)
        try:
            await send_verification_email(user.email, user.full_name, raw_token)
        except Exception as exc:
            print(f"[Brevo error] Failed to resend verification email to {user.email}: {exc}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not send verification email. Please try again later.",
            ) from exc

    return ResendVerificationResponse(
        message="If an unverified account exists for this email, a verification email has been sent.",
    )


@app.post("/auth/password-reset/request", response_model=PasswordResetResponse)
async def request_password_reset(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if user:
        try:
            if user.is_verified:
                raw_token = issue_password_reset_token(db, user.id)
                await send_password_reset_email(user.email, user.full_name, raw_token)
            else:
                raw_token = issue_verification_token(db, user.id)
                await send_verification_email(user.email, user.full_name, raw_token)
        except Exception as exc:
            print(f"[Brevo error] Could not send account email: {exc}")

    return PasswordResetResponse(
        message=(
            "If an account exists for this email, instructions have been sent. "
            "Unverified accounts receive an email verification link instead."
        ),
    )


@app.post("/auth/password-reset/confirm", response_model=PasswordResetResponse)
def confirm_password_reset(payload: PasswordResetConfirmRequest, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    token_row = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == hash_verification_token(payload.token))
        .first()
    )
    if not token_row:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset link")

    expires_at = token_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if token_row.used_at is not None or expires_at <= now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset link")

    user = db.query(User).filter(User.id == token_row.user_id).first()
    if not user or not user.is_verified:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset link")

    token_row.used_at = now
    user.password_hash = hash_password(payload.new_password)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.id != token_row.id,
        PasswordResetToken.used_at.is_(None),
    ).update({PasswordResetToken.used_at: now}, synchronize_session=False)
    db.commit()
    return PasswordResetResponse(message="Password reset successfully. You can now sign in.")


@app.post("/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified",
        )

    token = create_access_token(user.id)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
    )
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@app.post("/auth/logout")
def logout(response: Response):
    response.delete_cookie(key="access_token")
    return {"message": "Logged out"}


@app.get("/auth/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@app.get("/lists", response_model=list[ListResponse])
def get_lists(current_user: User = Depends(get_current_verified_user), db: Session = Depends(get_db)):
    shared_ids = [
        share.list_id
        for share in db.query(ListShare).filter(ListShare.user_id == current_user.id).all()
    ]
    query = db.query(TodoList).filter(TodoList.owner_id == current_user.id)
    if shared_ids:
        owned = query.all()
        shared = db.query(TodoList).filter(TodoList.id.in_(shared_ids)).all()
        lists = owned + [todo_list for todo_list in shared if todo_list.owner_id != current_user.id]
        lists.sort(key=lambda todo_list: todo_list.created_at)
    else:
        lists = query.order_by(TodoList.created_at.asc()).all()

    return [
        serialize_list(todo_list, db, get_list_role(todo_list, current_user.id, db))
        for todo_list in lists
    ]


@app.post("/lists", response_model=ListResponse, status_code=status.HTTP_201_CREATED)
def create_list(
    payload: ListCreateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = TodoList(name=payload.name, owner_id=current_user.id)
    db.add(todo_list)
    db.commit()
    db.refresh(todo_list)
    return serialize_list(todo_list, db)


@app.patch("/lists/{list_id}", response_model=ListResponse)
def rename_list(
    list_id: int,
    payload: ListUpdateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    todo_list.name = payload.name
    db.commit()
    db.refresh(todo_list)
    require_owner(todo_list, current_user.id)
    return serialize_list(todo_list, db)


@app.delete("/lists/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list(
    list_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    db.delete(todo_list)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/lists/{list_id}/shares", response_model=list[ShareResponse])
def get_list_shares(
    list_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_owner(todo_list, current_user.id)
    shares = db.query(ListShare).filter(ListShare.list_id == list_id).all()
    return [
        ShareResponse(
            id=share.id,
            email=share.user.email,
            full_name=share.user.full_name,
            role=share.role,
        )
        for share in shares
    ]


@app.post("/lists/{list_id}/shares", response_model=ShareResponse, status_code=status.HTTP_201_CREATED)
def create_list_share(
    list_id: int,
    payload: ShareCreateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_owner(todo_list, current_user.id)
    normalized_email = payload.email.strip().lower()
    target = db.query(User).filter(User.email == normalized_email).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No TaskFlow account exists with this email")
    if target.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot share a list with yourself")

    existing = db.query(ListShare).filter(ListShare.list_id == list_id, ListShare.user_id == target.id).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This person already has access to the list")

    share = ListShare(list_id=list_id, user_id=target.id, role=payload.role)
    db.add(share)
    db.commit()
    db.refresh(share)
    return ShareResponse(id=share.id, email=target.email, full_name=target.full_name, role=share.role)


@app.patch("/lists/{list_id}/shares/{share_id}", response_model=ShareResponse)
def update_list_share(
    list_id: int,
    share_id: int,
    payload: ShareUpdateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_owner(todo_list, current_user.id)
    share = db.query(ListShare).filter(ListShare.id == share_id, ListShare.list_id == list_id).first()
    if not share:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share not found")
    share.role = payload.role
    db.commit()
    db.refresh(share)
    return ShareResponse(id=share.id, email=share.user.email, full_name=share.user.full_name, role=share.role)


@app.delete("/lists/{list_id}/shares/{share_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list_share(
    list_id: int,
    share_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_owner(todo_list, current_user.id)
    share = db.query(ListShare).filter(ListShare.id == share_id, ListShare.list_id == list_id).first()
    if not share:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share not found")
    db.delete(share)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/lists/{list_id}/items", response_model=list[ItemResponse])
def get_items(
    list_id: int,
    filter_status: Optional[str] = None,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    query = db.query(TodoItem).filter(TodoItem.list_id == todo_list.id)
    if filter_status == "open":
        query = query.filter(TodoItem.is_done.is_(False))
    elif filter_status == "completed":
        query = query.filter(TodoItem.is_done.is_(True))
    return query.order_by(TodoItem.position.asc(), TodoItem.created_at.asc(), TodoItem.id.asc()).all()


@app.put("/lists/{list_id}/items/order", response_model=list[ItemResponse])
def reorder_items(
    list_id: int,
    payload: ItemReorderRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_editor(todo_list, current_user.id, db)
    items = db.query(TodoItem).filter(TodoItem.list_id == todo_list.id).all()
    items_by_id = {item.id: item for item in items}
    if len(payload.item_ids) != len(items) or set(payload.item_ids) != set(items_by_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Provide each list item exactly once")

    for position, item_id in enumerate(payload.item_ids):
        items_by_id[item_id].position = position
    db.commit()
    return [items_by_id[item_id] for item_id in payload.item_ids]


@app.delete("/lists/{list_id}/items/completed", status_code=status.HTTP_204_NO_CONTENT)
def clear_completed_items(
    list_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_editor(todo_list, current_user.id, db)
    db.query(TodoItem).filter(
        TodoItem.list_id == todo_list.id,
        TodoItem.is_done.is_(True),
    ).delete(synchronize_session=False)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/lists/{list_id}/items", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(
    list_id: int,
    payload: ItemCreateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    todo_list = get_user_list_or_404(db, list_id, current_user.id)
    require_editor(todo_list, current_user.id, db)
    last_position = db.query(func.max(TodoItem.position)).filter(TodoItem.list_id == todo_list.id).scalar()
    item = TodoItem(
        title=payload.title,
        due_date=payload.due_date,
        is_done=False,
        position=(last_position if last_position is not None else -1) + 1,
        list_id=todo_list.id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.patch("/items/{item_id}", response_model=ItemResponse)
def update_item(
    item_id: int,
    payload: ItemUpdateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    item = db.query(TodoItem).filter(TodoItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task item not found")
    todo_list = get_user_list_or_404(db, item.list_id, current_user.id)
    require_editor(todo_list, current_user.id, db)

    if payload.title is not None:
        item.title = payload.title
    if payload.is_done is not None:
        item.is_done = payload.is_done
    if payload.due_date is not None:
        item.due_date = payload.due_date

    db.commit()
    db.refresh(item)
    return item


@app.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db),
):
    item = db.query(TodoItem).filter(TodoItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task item not found")
    todo_list = get_user_list_or_404(db, item.list_id, current_user.id)
    require_editor(todo_list, current_user.id, db)

    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
