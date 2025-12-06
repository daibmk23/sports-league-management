from django.core.management.base import BaseCommand
from api.utils.db_utils import run_init_sql

class Command(BaseCommand):
    help = 'Initialize the database schema from init.sql'

    def handle(self, *args, **options):
        self.stdout.write('Initializing database schema...')
        try:
            run_init_sql()
            self.stdout.write(self.style.SUCCESS('Successfully initialized database schema.'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Failed to initialize schema: {e}'))
