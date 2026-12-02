from contextlib import contextmanager
import mysql.connector
from mysql.connector import pooling
from backend.config import Config

_pool = None


def _get_pool():
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name="floravision_pool",
            pool_size=8,
            pool_reset_session=True,
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DATABASE,
            charset="utf8mb4",
            collation="utf8mb4_unicode_ci",
        )
    return _pool


@contextmanager
def get_db_connection():
    conn = _get_pool().get_connection()
    try:
        yield conn
    finally:
        conn.close()


def check_db_health() -> tuple[bool, str | None]:
    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT 1")
            cur.fetchone()
            cur.close()
        return True, None
    except mysql.connector.Error as exc:
        return False, str(exc)
