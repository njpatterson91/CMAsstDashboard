# Quick Setup to Run Seed Data

## Step 1: Install Python Dependencies

```bash
cd backend
pip3 install -r requirements.txt
```

If you don't have pip3, you might need to install it or use `pip` instead:
```bash
pip install -r requirements.txt
```

## Step 2: Run the Comprehensive Seed

After dependencies are installed:

```bash
cd ..
./seed_comprehensive.sh
```

Or run directly:
```bash
cd backend
python3 -c "from app.seed_comprehensive import init_comprehensive_db; init_comprehensive_db()"
```

## What Gets Installed

The requirements include:
- SQLAlchemy (database ORM)
- FastAPI (web framework)
- PyPDF2 (PDF handling)
- Uvicorn (server)
- And other backend dependencies

## Troubleshooting

**If you get "No module named 'sqlalchemy'":**
- Make sure you're in the backend directory
- Run `pip3 install -r requirements.txt`
- Try using `pip` instead of `pip3` if pip3 doesn't exist

**If pip3 is not found:**
- Install Python 3: `brew install python3` (on macOS)
- Or use `python -m pip install -r requirements.txt`

**If you want to use a virtual environment (recommended):**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..
./seed_comprehensive.sh
```
