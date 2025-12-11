from api.utils.db_utils import execute_query

class StatisticModel:
    """
    Model for Statistics (Player Stats, Team Standings).
    """

    @staticmethod
    def get_player_stats():
        """
        Returns player statistics compatible with MOCK_PLAYER_STATS.
        """
        query = """
            SELECT 
                u.user_ID as playerId,
                u.user_name as name,
                t.name as team,
                COUNT(mrp.match_id) as appearances,
                COALESCE(SUM(s.goal), 0) as goals,
                COALESCE(SUM(s.assist), 0) as assists,
                (
                    SELECT COUNT(*) 
                    FROM player_card_history pch 
                    WHERE pch.player_ID = u.user_ID AND pch.card_type LIKE '%%Yellow%%'
                ) as yellowCards,
                (
                    SELECT COUNT(*) 
                    FROM player_card_history pch 
                    WHERE pch.player_ID = u.user_ID AND pch.card_type = 'Red'
                ) as redCards,
                (COUNT(mrp.match_id) * 90) as minutes, 
                CASE 
                    WHEN EXISTS (
                        SELECT 1 FROM injury_history ih 
                        WHERE ih.user_ID = u.user_ID 
                        AND ih.recovery_end_date > CURDATE() 
                    ) THEN 'injured'
                    ELSE 'active'
                END as status
            FROM 
                user u
            JOIN 
                player p ON u.user_ID = p.user_ID
            JOIN 
                player_in_team pit ON p.user_ID = pit.player_ID
            JOIN 
                team t ON pit.team_ID = t.team_ID
            LEFT JOIN 
                match_roster_player mrp ON p.user_ID = mrp.player_ID
            LEFT JOIN 
                statistic s ON mrp.statistic_ID = s.statistic_ID
            GROUP BY 
                u.user_ID, u.user_name, t.name
        """
        return execute_query(query)

    @staticmethod
    def get_standings():
        """
        Returns league standings compatible with MOCK_STANDINGS.
        Shape: rank, team, played, w, d, l, gf, ga, gd, pts
        We need to calculate this from the 'match' table.
        This is a complex aggregation usually done with UNION of host and away stats.
        """
        query = """
        SELECT
            RANK() OVER (ORDER BY SUM(combined_stats.pts) DESC, (SUM(combined_stats.gf) - SUM(combined_stats.ga)) DESC, SUM(combined_stats.gf) DESC) as rank_no,
            combined_stats.team_name as team,
            SUM(combined_stats.played) as played,
            SUM(combined_stats.w) as w,
            SUM(combined_stats.d) as d,
            SUM(combined_stats.l) as l,
            SUM(combined_stats.gf) as gf,
            SUM(combined_stats.ga) as ga,
            (SUM(combined_stats.gf) - SUM(combined_stats.ga)) as gd,
            SUM(combined_stats.pts) as pts
        FROM (
            -- Host Stats
            SELECT 
                t.name as team_name,
                COUNT(m.match_id) as played,
                SUM(CASE WHEN m.host_team_score > m.away_team_score THEN 1 ELSE 0 END) as w,
                SUM(CASE WHEN m.host_team_score = m.away_team_score THEN 1 ELSE 0 END) as d,
                SUM(CASE WHEN m.host_team_score < m.away_team_score THEN 1 ELSE 0 END) as l,
                SUM(m.host_team_score) as gf,
                SUM(m.away_team_score) as ga,
                SUM(CASE 
                    WHEN m.host_team_score > m.away_team_score THEN 3 
                    WHEN m.host_team_score = m.away_team_score THEN 1 
                    ELSE 0 
                END) as pts
            FROM team t
            LEFT JOIN `match` m ON t.team_ID = m.host_team_ID
            WHERE m.match_id IS NOT NULL -- Only count actually played matches
            GROUP BY t.team_ID, t.name

            UNION ALL

            -- Away Stats
            SELECT 
                t.name as team_name,
                COUNT(m.match_id) as played,
                SUM(CASE WHEN m.away_team_score > m.host_team_score THEN 1 ELSE 0 END) as w,
                SUM(CASE WHEN m.away_team_score = m.host_team_score THEN 1 ELSE 0 END) as d,
                SUM(CASE WHEN m.away_team_score < m.host_team_score THEN 1 ELSE 0 END) as l,
                SUM(m.away_team_score) as gf,
                SUM(m.host_team_score) as ga,
                SUM(CASE 
                    WHEN m.away_team_score > m.host_team_score THEN 3 
                    WHEN m.away_team_score = m.host_team_score THEN 1 
                    ELSE 0 
                END) as pts
            FROM team t
            LEFT JOIN `match` m ON t.team_ID = m.away_team_ID
            WHERE m.match_id IS NOT NULL
            GROUP BY t.team_ID, t.name
        ) as combined_stats
        GROUP BY combined_stats.team_name
        ORDER BY pts DESC, gd DESC, gf DESC;
        """
        # Note: Added 'rank_no' logic alias.
        return execute_query(query)
