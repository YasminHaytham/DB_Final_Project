# Bookstore

## Run locally

1. Run `database/schema.sql`, then `database/triggers.sql`, `database/checkout.sql`, and `database/sample_data.sql` in MySQL. `checkout.sql` installs the checkout, logout, and past-order procedures used by the API.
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
