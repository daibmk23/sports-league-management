"""
Base model with common functionality.
"""
from .db_utils import execute_query
from datetime import date


class BaseModel:
    """Base model with shared utilities."""
    
    @staticmethod
    def get_system_date():
        """Get the current system date from app_state."""
        sql = "SELECT current_day, current_month, current_year FROM app_state WHERE id = 1"
        result = execute_query(sql, fetch_one=True)
        if result:
            return {
                'day': result['current_day'],
                'month': result['current_month'],
                'year': result['current_year']
            }
        # Fallback to today
        today = date.today()
        return {'day': today.day, 'month': today.month, 'year': today.year}
    
    @staticmethod
    def get_system_date_obj():
        """Get system date as Python date object."""
        d = BaseModel.get_system_date()
        return date(d['year'], d['month'], d['day'])
    
    @staticmethod
    def compare_dates(d1_day, d1_month, d1_year, d2_day, d2_month, d2_year):
        """
        Compare two dates.
        Returns: -1 if d1 < d2, 0 if equal, 1 if d1 > d2
        """
        date1 = date(d1_year, d1_month, d1_day)
        date2 = date(d2_year, d2_month, d2_day)
        if date1 < date2:
            return -1
        elif date1 > date2:
            return 1
        return 0
    
    @staticmethod
    def is_date_past(day, month, year):
        """Check if a date is in the past relative to system date."""
        sys_date = BaseModel.get_system_date()
        return BaseModel.compare_dates(day, month, year, 
                                       sys_date['day'], sys_date['month'], sys_date['year']) < 0
    
    @staticmethod
    def is_date_today(day, month, year):
        """Check if a date is the current system date."""
        sys_date = BaseModel.get_system_date()
        return (day == sys_date['day'] and 
                month == sys_date['month'] and 
                year == sys_date['year'])
    
    @staticmethod
    def is_date_future(day, month, year):
        """Check if a date is in the future relative to system date."""
        sys_date = BaseModel.get_system_date()
        return BaseModel.compare_dates(day, month, year,
                                       sys_date['day'], sys_date['month'], sys_date['year']) > 0
