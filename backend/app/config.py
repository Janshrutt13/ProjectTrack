import os
from dataclasses import dataclass
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parents[1] / '.env')

@dataclass(frozen=True)
class Settings:
    archive_bytes: int = int(os.getenv('MAX_ARCHIVE_BYTES', '20000000'))
    extracted_bytes: int = int(os.getenv('MAX_EXTRACTED_BYTES', '40000000'))
    source_files: int = int(os.getenv('MAX_SOURCE_FILES', '250'))
    file_bytes: int = int(os.getenv('MAX_FILE_BYTES', '150000'))
    concurrency: int = int(os.getenv('MAX_CONCURRENT_ANALYSES', '2'))
    rate: int = int(os.getenv('RATE_LIMIT_PER_MINUTE', '12'))
    github_token: str = os.getenv('GITHUB_TOKEN', '')
    gemini_key: str = os.getenv('GEMINI_API_KEY', '')
    gemini_model: str = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
    ai_tokens: int = int(os.getenv('AI_MAX_OUTPUT_TOKENS', '4096'))
    context_chars: int = int(os.getenv('AI_MAX_CONTEXT_CHARS', '18000'))
    ai_hourly_limit: int = int(os.getenv('AI_MAX_REQUESTS_PER_HOUR', '30'))
    origins: tuple[str, ...] = tuple(os.getenv('CORS_ORIGINS', 'http://127.0.0.1:5173,http://localhost:5173').split(','))

settings = Settings()
