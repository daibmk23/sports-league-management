from api.utils.db_utils import execute_query
from datetime import date

class MatchModel:
    """
    Model for Match related queries.
    """

    @staticmethod
    def get_matches():
        """
        Returns matches compatible with MOCK_MATCHES structure.
        """
        # We need to construct the date string and infer status.
        # MySQL CONCAT for date: CONCAT(day, ' ', month, ' ', year) - needs month name?
        # Frontend expects "YYYY-MM-DD" or similar accessible format.
        # Status: logic to determine if Pending or Finished. 
        # For this sample, we'll check if date < current_date -> Finished, else Pending.
        
        query = """
            SELECT 
                m.match_id as id,
                m.week as round,
                m.leagueID as league, -- Or join League table to get name
                -- JSON objects for teams to match specific structure if needed, 
                -- but flat structure is easier to map in Controller. 
                -- We will return flat and map in Python if needed, or JSON_OBJECT in MySQL 8.
                th.team_ID as home_id,
                th.name as home_name,
                ta.team_ID as away_id,
                ta.name as away_name, 
                CONCAT(m.year, '-', LPAD(m.month, 2, '0'), '-', LPAD(m.day, 2, '0')) as date_iso,
                CASE 
                    WHEN (m.year < YEAR(CURDATE())) OR 
                         (m.year = YEAR(CURDATE()) AND m.month < MONTH(CURDATE())) OR
                         (m.year = YEAR(CURDATE()) AND m.month = MONTH(CURDATE()) AND m.day < DAY(CURDATE()))
                    THEN 'Finished'
                    ELSE 'Pending'
                END as status
            FROM `match` m
            JOIN team th ON m.host_team_ID = th.team_ID
            JOIN team ta ON m.away_team_ID = ta.team_ID
        """
        results = execute_query(query)
        
        # Post-processing to match strict JSON structure of MOCK_MATCHES
        # MOCK_MATCHES structure:
        # { 
        #   id: "...", round: 5, status: "...", date: "...", league: "...",
        #   teamHome: { id: "...", name: "..." },
        #   teamAway: { id: "...", name: "..." }
        # }
        
        formatted_matches = []
        if results:
            for row in results:
                formatted_matches.append({
                    'id': row['id'],
                    'round': row['round'],
                    'league': row['league'],
                    'status': row['status'],
                    'date': row['date_iso'],
                    'teamHome': {'id': row['home_id'], 'name': row['home_name']},
                    'teamAway': {'id': row['away_id'], 'name': row['away_name']}
                })
        return formatted_matches
