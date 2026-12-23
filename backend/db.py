import os

import pymysql
from dotenv import load_dotenv

load_dotenv()


def get_db():
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "bookstore"),
        cursorclass=pymysql.cursors.DictCursor,
    )
