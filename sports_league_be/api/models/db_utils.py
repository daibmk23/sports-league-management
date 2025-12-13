"""
Database utility functions for executing raw SQL queries.
"""
from django.db import connection


def execute_query(sql: str, params: list = None, fetch_one: bool = False):
    """
    Execute a SQL query and return results as list of dictionaries.
    
    Args:
        sql: SQL query string
        params: List of parameters for parameterized query
        fetch_one: If True, return only the first result
    
    Returns:
        List of dictionaries or single dictionary if fetch_one=True
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, params or [])
        
        # For SELECT queries
        if cursor.description:
            columns = [col[0] for col in cursor.description]
            results = [dict(zip(columns, row)) for row in cursor.fetchall()]
            
            if fetch_one:
                return results[0] if results else None
            return results
        
        # For INSERT/UPDATE/DELETE queries
        return cursor.rowcount


def execute_insert(sql: str, params: list = None):
    """Execute an INSERT query and return the last inserted ID."""
    with connection.cursor() as cursor:
        cursor.execute(sql, params or [])
        return cursor.lastrowid


def execute_many(sql: str, params_list: list):
    """Execute the same query multiple times with different parameters."""
    with connection.cursor() as cursor:
        cursor.executemany(sql, params_list)
        return cursor.rowcount
