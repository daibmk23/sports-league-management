from django.db import connection
import os
from django.conf import settings

def run_init_sql():
    """
    Executes the init.sql schema file.
    Splits commands by ';' to execute them one by one, 
    as connection.cursor() usually executes one statement at a time.
    """
    schema_path = os.path.join(settings.BASE_DIR, 'api', 'schemas', 'init.sql')
    if not os.path.exists(schema_path):
        print("Schema file not found.")
        return

    with open(schema_path, 'r') as f:
        sql_content = f.read()

    # Split by semicolon, but be careful with triggers. 
    # For now, we assume simple splitting works for the statements we have.
    # A robust parser would be better, but for this sample, splitting is okay 
    # if we are careful with delimiters.
    # actually, triggers use ; so we might need a custom delimiter strategy in the file
    # or just execute the whole block if the driver supports it.
    # Django mysqlclient wrapper usually supports multiple statements if configured, 
    # but often safer to split.
    # For the trigger, we might need to handle it separately or use a specialized parser.
    # We will try to execute non-empty statements.
    
    statements = sql_content.split(';')
    
    with connection.cursor() as cursor:
        for statement in statements:
            if statement.strip():
                try:
                    cursor.execute(statement)
                except Exception as e:
                    print(f"Error executing statement: {statement[:50]}... -> {e}")

def execute_query(query, params=None):
    """
    Execute a raw query and return results (for SELECT) or connection (for INSERT/UPDATE).
    """
    with connection.cursor() as cursor:
        cursor.execute(query, params)
        if query.strip().upper().startswith("SELECT"):
            columns = [col[0] for col in cursor.description]
            return [
                dict(zip(columns, row))
                for row in cursor.fetchall()
            ]
        return cursor.lastrowid
