# EchoPulse

EchoPulse turns a spoken or written reflection into an animated emotional
landscape. Each analyzed passage becomes a colored, moving “blob” representing
one of five categories: hope, sorrow, transformation, mixed feelings, or
reflection.

The project began as **Hopes & Sorrows**, which is why that older name still
appears in some Python package names and page copy.

## What the application does

1. A visitor records a short voice message in the browser, or types a reflection
   in the no-key demo.
2. Voice recordings are sent to AssemblyAI, which converts speech to text and
   can separate speakers.
3. Python analyzes the resulting text and chooses an emotion category, score,
   intensity, and confidence.
4. SQLite stores the transcript and result.
5. JavaScript asks the Python API for those results and draws animated blobs in
   the browser.
6. The statistics page summarizes all stored reflections.

The emotion categories are creative interpretations, not medical or
psychological diagnoses.

## Python-friendly architecture

| Part | Role | Python analogy |
| --- | --- | --- |
| Flask | Serves pages and JSON API endpoints | A small Python web server |
| HTML templates | Define page structure | Formatted strings used to build pages |
| CSS | Controls layout, colors, and typography | A visual configuration layer |
| JavaScript | Records audio and animates blobs in the browser | Python code that runs on the visitor’s computer |
| AssemblyAI | Converts uploaded voice audio to text | An external Python API call |
| Local analyzer | Always-available linguistic emotion classifier | A deterministic Python function |
| Transformers | Optional downloaded ML sentiment model | A large local Python ML dependency |
| OpenAI | Optional contextual analysis enhancement | A second external API call |
| SQLAlchemy + SQLite | Stores sessions, speakers, transcripts, and results | Python objects backed by a local database file |
| Socket.IO | Sends live updates to open browsers | Events instead of repeated polling |

## Analysis modes

- **Local demo — ready by default.** Type a reflection on `/app`; no API keys or
  network AI calls are required. Supported browsers can also transcribe a short
  voice reflection through their built-in speech-recognition service.
- **Voice mode — requires AssemblyAI.** Add `ASSEMBLYAI_API_KEY` to `.env`.
- **Transformer enhancement — optional.** Run `pip install -r requirements-ml.txt`
  and set `ENABLE_TRANSFORMER_MODEL=true`.
  The first analysis downloads a large Hugging Face model.
- **OpenAI enhancement — optional.** Add `OPENAI_API_KEY` and set
  `ENABLE_LLM=true`.

## Run locally

Requirements: Python 3.11–3.14 and a modern browser.

```bash
git clone https://github.com/pejman93/echopulse.git
cd echopulse
make install
cp env.template .env
make setup-db
make run-web
```

Open <http://127.0.0.1:8080>. The local text demo works even if the API-key
placeholders in `.env` have not been replaced.

You can also run the commands directly:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/setup_db.py
.venv/bin/python scripts/run_web.py
```

## Test

```bash
make test
```

The tests cover the emotion classifier, main pages, status API, text validation,
database persistence, and the no-key demo flow. Network services are excluded
from the default test suite so tests remain repeatable.

## Configuration

Copy `env.template` to `.env`. Never commit `.env`; it may contain private keys.

Important settings:

- `ASSEMBLYAI_API_KEY`: required only for voice transcription
- `OPENAI_API_KEY`: required only for optional OpenAI analysis
- `ENABLE_TRANSFORMER_MODEL`: `false` by default for fast startup
- `ENABLE_LLM`: `false` by default
- `DATABASE_URL`: SQLite database location
- `SECRET_KEY`: set a long random value in production (random per start if unset)

## Important source locations

```text
src/hopes_sorrows/
├── analysis/                # Audio transcription and emotion analysis
├── core/config.py           # Environment and path configuration
├── data/                    # SQLAlchemy database models and operations
└── web/
    ├── api/app.py           # Flask pages and API routes
    ├── templates/           # HTML pages
    └── static/              # CSS, JavaScript, and images
tests/                       # Repeatable automated tests
scripts/                     # Setup and local run commands
```

## Deploy on Railway

The repository includes a `Dockerfile` and `railway.json`, so Railway builds it
automatically.

1. In Railway, create a project from this GitHub repository.
2. Add a **Volume** to the service, mounted at `/app/data`, so the database
   survives redeploys.
3. Under **Variables**, add `SECRET_KEY` (a long random string) and, for voice
   mode, `ASSEMBLYAI_API_KEY`. Optional: `OPENAI_API_KEY` with `ENABLE_LLM=true`,
   and `RATE_LIMIT_PER_HOUR` (default 20). For the Impressum and privacy page,
   add `IMPRINT_NAME`, `IMPRINT_ADDRESS` (commas start a new line) and
   `IMPRINT_EMAIL`.
4. Under **Settings → Networking**, add a custom domain such as
   `echopulse.example.com`, then create the CNAME record Railway shows at your
   DNS provider. Railway issues the HTTPS certificate.

## Deployment notes

The production entry point is `wsgi:app`. A conventional Gunicorn command is:

```bash
gunicorn --worker-class gthread --workers 1 --threads 16 --bind 0.0.0.0:$PORT wsgi:app
```

A public deployment needs:

1. HTTPS, because browsers require a secure page for microphone access.
2. Persistent storage for SQLite, or a managed database replacement.
3. `SECRET_KEY` and any API keys configured as host-managed secrets.
4. Upload-size and request-timeout settings suitable for audio processing.
5. The contact details above, and a privacy page (`/privacy`) that matches how
   you run it: voice recordings are sent to AssemblyAI's EU servers.
   Browser speech recognition may also use the browser vendor's speech service.

Do not describe EchoPulse as a clinical diagnostic system. It is an educational
and artistic sentiment-visualization project.

## License

MIT — see `LICENSE`.
