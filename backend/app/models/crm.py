from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class HCPProfile(Base):
    __tablename__ = "hcp_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    preferences: Mapped[str | None] = mapped_column(Text)
    compliance_status: Mapped[str] = mapped_column(String(50), default="clear")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    interactions: Mapped[list["Interaction"]] = relationship(back_populates="hcp")


class Interaction(Base):
    __tablename__ = "interactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    hcp_id: Mapped[int | None] = mapped_column(ForeignKey("hcp_profiles.id"), nullable=True)
    raw_text: Mapped[str] = mapped_column(Text)
    hcp_name: Mapped[str | None] = mapped_column(String(255), index=True)
    product_mentioned: Mapped[str | None] = mapped_column(String(255), index=True)
    sentiment: Mapped[str | None] = mapped_column(String(50))
    follow_up_date: Mapped[str | None] = mapped_column(String(64))
    topic_discussed: Mapped[str | None] = mapped_column(Text)
    material_shared: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    rep_name: Mapped[str | None] = mapped_column(String(255))
    occurred_at: Mapped[str | None] = mapped_column(String(64), index=True)
    interaction_type: Mapped[str | None] = mapped_column(String(255), nullable=True)
    date: Mapped[str | None] = mapped_column(String(64), nullable=True)
    time: Mapped[str | None] = mapped_column(String(64), nullable=True)
    attendees: Mapped[str | None] = mapped_column(Text, nullable=True)
    outcomes: Mapped[str | None] = mapped_column(Text, nullable=True)
    compliance_status: Mapped[str] = mapped_column(String(50), default="pending")
    is_official: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    hcp: Mapped[HCPProfile | None] = relationship(back_populates="interactions")
    follow_ups: Mapped[list["FollowUpTask"]] = relationship(back_populates="interaction")
    compliance_reviews: Mapped[list["ComplianceReview"]] = relationship(back_populates="interaction")


class FollowUpTask(Base):
    __tablename__ = "follow_up_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    interaction_id: Mapped[int | None] = mapped_column(ForeignKey("interactions.id"), nullable=True)
    hcp_name: Mapped[str | None] = mapped_column(String(255), index=True)
    due_date: Mapped[str] = mapped_column(String(64), index=True)
    description: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(50), default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    interaction: Mapped[Interaction | None] = relationship(back_populates="follow_ups")


class ComplianceReview(Base):
    __tablename__ = "compliance_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    interaction_id: Mapped[int | None] = mapped_column(ForeignKey("interactions.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(50), index=True)
    risk_level: Mapped[str] = mapped_column(String(50))
    findings: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    interaction: Mapped[Interaction | None] = relationship(back_populates="compliance_reviews")
