"""Export all tasks from PostgreSQL to a UTF-8 CSV file."""

import csv
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

SCRIPT_DIR = Path(__file__).resolve().parent
load_dotenv(SCRIPT_DIR / ".env")

OUTPUT_FILE = SCRIPT_DIR / "tasks_export.csv"
COLUMNS = ["id", "title", "description", "status", "created_at"]


def main() -> None:
    connection_parameters = {
        "host": os.getenv("DB_HOST", "localhost"),
        "port": int(os.getenv("DB_PORT", "5432")),
        "dbname": os.getenv("DB_NAME", "task_manager"),
        "user": os.getenv("DB_USER", "postgres"),
        "password": os.getenv("DB_PASSWORD", ""),
    }

    try:
        with psycopg.connect(**connection_parameters) as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT id, title, description, status, created_at
                    FROM tasks
                    ORDER BY created_at DESC, id DESC
                    """
                )
                rows = cursor.fetchall()

        # utf-8-sig helps Excel correctly detect UTF-8 text (including Cyrillic).
        with OUTPUT_FILE.open("w", newline="", encoding="utf-8-sig") as csv_file:
            writer = csv.writer(csv_file)
            writer.writerow(COLUMNS)
            writer.writerows(rows)

        print(f"Export complete: {len(rows)} task(s) saved to {OUTPUT_FILE}")
    except psycopg.Error as error:
        raise SystemExit(f"PostgreSQL connection/query error: {error}") from error
    except OSError as error:
        raise SystemExit(f"Could not write CSV file: {error}") from error


if __name__ == "__main__":
    main()
