from typing import Literal
from pydantic import BaseModel, Field

Side = Literal["plaintiff", "defendant"]
StrengthLevel = Literal["weak", "medium", "strong"]
EdgeType = Literal["support", "attack"]


class DocumentInput(BaseModel):
    id: str
    text: str
    case_numbers: list[str] = Field(default_factory=list)


class RawClaim(BaseModel):
    speaker_he: str = Field(description="הדובר בעברית, למשל התובע, התובעת, הנתבע, הנתבעת")
    claim_he: str = Field(description="ניסוח תמציתי וברור של הטענה בעברית")
    strength_level: StrengthLevel = Field(description="עוצמת הטענה לפי הראיות: weak, medium או strong")
    quote_he: str = Field(description="ציטוט מדויק מילה במילה מתוך הטקסט המקורי")


class RawClaimsList(BaseModel):
    claims: list[RawClaim]


class Evidence(BaseModel):
    quote_he: str


class Node(BaseModel):
    id: str
    side: Side
    speaker_he: str
    claim_he: str
    strength_level: StrengthLevel
    evidence: Evidence


class Edge(BaseModel):
    source: str = Field(description="מזהה הטענה המשפיעה (התומכת או התוקפת)")
    target: str = Field(description="מזהה הטענה המושפעת")
    type: EdgeType


class RelationsResult(BaseModel):
    scope_he: str = Field(description="תיאור קצר של נושא התביעה בעברית")
    root_id: str = Field(description="מזהה הטענה המרכזית של התביעה")
    edges: list[Edge]


class ExtractionOutput(BaseModel):
    document_id: str
    case_numbers: list[str] = Field(default_factory=list)
    scope_he: str
    root_id: str
    nodes: list[Node]
    edges: list[Edge]