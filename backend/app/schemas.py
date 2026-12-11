"""Version 1 wire models. Mirrored by src/schemas/analysis.ts."""
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

class Model(BaseModel):
    model_config = ConfigDict(extra='forbid')

class Evidence(Model):
    id: str
    path: str
    startLine: int = Field(ge=1)
    endLine: int = Field(ge=1)
    commitSha: str
    classification: Literal['verified', 'inferred', 'suggested'] = 'verified'
    explanation: str

class Symbol(Model):
    name: str
    kind: str
    startLine: int
    endLine: int

class SourceFile(Model):
    id: str
    path: str
    language: str
    content: str
    role: str
    reasons: list[str]
    symbols: list[Symbol] = []
    evidenceIds: list[str]

class Node(Model):
    id: str
    label: str
    type: str
    responsibility: str
    classification: Literal['verified', 'inferred', 'suggested'] = 'verified'
    evidenceIds: list[str]
    fileId: str | None = None
    group: str

class Edge(Model):
    id: str
    source: str
    target: str
    type: str
    explanation: str
    classification: Literal['verified', 'inferred', 'suggested'] = 'verified'
    evidenceIds: list[str]

class Graph(Model):
    nodes: list[Node]
    edges: list[Edge]
    groups: list[str]

class Technology(Model):
    name: str
    category: str
    description: str
    usage: Literal['imported', 'installed']
    evidenceIds: list[str]

class FlowStep(Model):
    nodeId: str
    title: str
    explanation: str
    evidenceIds: list[str]

class Flow(Model):
    id: str
    title: str
    classification: Literal['inferred'] = 'inferred'
    description: str
    steps: list[FlowStep]

class Lesson(Model):
    id: str
    title: str
    objective: str
    concept: str
    explanation: str
    application: str
    tradeoff: str
    misconception: str
    checkpoint: str
    prerequisites: list[str]
    nodeIds: list[str]
    evidenceIds: list[str]
    resourceIds: list[str]

class Question(Model):
    id: str
    moduleId: str
    kind: Literal['multiple-choice', 'written', 'scenario', 'code-comprehension', 'component', 'trace', 'reasoning']
    prompt: str
    options: list[str] = []
    correctIndex: int | None = None
    explanation: str
    rubric: list[str]
    evidenceIds: list[str]

class Resource(Model):
    id: str
    title: str
    url: str
    relevance: str
    technology: str
    difficulty: str = 'All levels'

class Coverage(Model):
    analyzedFiles: int
    skippedFiles: int
    languages: list[str]
    unresolvedDependencies: list[str]
    limitations: list[str]
    partial: bool

class Progress(Model):
    studied: list[str] = []
    mastered: list[str] = []
    difficulty: Literal['Beginner', 'Intermediate', 'Advanced'] = 'Beginner'
    objective: str = 'Understand my project'

class Attempt(Model):
    questionId: str
    answer: str
    result: str
    feedback: str
    at: str

class InterviewTurn(Model):
    question: str
    answer: str
    feedback: str
    evidenceIds: list[str]
    at: str

class Explanation(Model):
    title: str
    text: str
    evidenceIds: list[str]
    classification: Literal['inferred', 'suggested'] = 'inferred'
    rubricFeedback: list[str] = []
    followUp: str = ''
    verdict: Literal['correct','partial','incorrect','not_evaluated'] = 'not_evaluated'

class AnalysisBundle(Model):
    schemaVersion: Literal['1.0'] = '1.0'
    repository: str
    branch: str
    commitSha: str
    analyzedAt: str
    fixture: bool = False
    overview: str
    techStack: list[Technology]
    architecture: Graph
    knowledgeGraph: Graph
    systemFlows: list[Flow]
    importantCode: list[SourceFile]
    learningModules: list[Lesson]
    assessmentQuestions: list[Question]
    interviewQuestions: list[Question]
    resources: list[Resource]
    evidence: list[Evidence]
    analysisWarnings: list[str]
    coverageMetadata: Coverage
    learningProgress: Progress = Field(default_factory=Progress)
    assessmentHistory: list[Attempt] = []
    interviewHistory: list[InterviewTurn] = []
    generatedExplanations: dict[str, Explanation] = {}
