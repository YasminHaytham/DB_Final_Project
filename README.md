# Bookstore

## Run locally

1. Run `database/schema.sql`, then `database/triggers.sql`, `database/sample_data.sql`, and `database/tests.sql` in MySQL.
2. In `backend`, install dependencies and start the API:
   ```sh
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```
3. In `frontend`, install dependencies and start the UI:
   ```sh
   npm install
   npm run dev
   ```