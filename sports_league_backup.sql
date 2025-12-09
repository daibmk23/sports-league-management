-- MySQL dump 10.13  Distrib 8.0.44, for Linux (x86_64)
--
-- Host: localhost    Database: sports_league
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Temporary view structure for view `active_market_listings`
--

DROP TABLE IF EXISTS `active_market_listings`;
/*!50001 DROP VIEW IF EXISTS `active_market_listings`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `active_market_listings` AS SELECT 
 1 AS `listing_ID`,
 1 AS `player_ID`,
 1 AS `player_name`,
 1 AS `position`,
 1 AS `age`,
 1 AS `nationality`,
 1 AS `overall_rating`,
 1 AS `asking_price`,
 1 AS `seller_team_ID`,
 1 AS `seller_team_name`,
 1 AS `listed_date`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin` (
  `user_ID` varchar(8) NOT NULL,
  `phone_number` varchar(15) DEFAULT NULL,
  PRIMARY KEY (`user_ID`),
  CONSTRAINT `admin_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
INSERT INTO `admin` VALUES ('ADM00001','+905550000001');
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group`
--

LOCK TABLES `auth_group` WRITE;
/*!40000 ALTER TABLE `auth_group` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_group_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group_permissions`
--

LOCK TABLES `auth_group_permissions` WRITE;
/*!40000 ALTER TABLE `auth_group_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_permission` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `content_type_id` int NOT NULL,
  `codename` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_permission`
--

LOCK TABLES `auth_permission` WRITE;
/*!40000 ALTER TABLE `auth_permission` DISABLE KEYS */;
INSERT INTO `auth_permission` VALUES (1,'Can add log entry',1,'add_logentry'),(2,'Can change log entry',1,'change_logentry'),(3,'Can delete log entry',1,'delete_logentry'),(4,'Can view log entry',1,'view_logentry'),(5,'Can add permission',2,'add_permission'),(6,'Can change permission',2,'change_permission'),(7,'Can delete permission',2,'delete_permission'),(8,'Can view permission',2,'view_permission'),(9,'Can add group',3,'add_group'),(10,'Can change group',3,'change_group'),(11,'Can delete group',3,'delete_group'),(12,'Can view group',3,'view_group'),(13,'Can add user',4,'add_user'),(14,'Can change user',4,'change_user'),(15,'Can delete user',4,'delete_user'),(16,'Can view user',4,'view_user'),(17,'Can add content type',5,'add_contenttype'),(18,'Can change content type',5,'change_contenttype'),(19,'Can delete content type',5,'delete_contenttype'),(20,'Can view content type',5,'view_contenttype'),(21,'Can add session',6,'add_session'),(22,'Can change session',6,'change_session'),(23,'Can delete session',6,'delete_session'),(24,'Can view session',6,'view_session');
/*!40000 ALTER TABLE `auth_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_user`
--

DROP TABLE IF EXISTS `auth_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `password` varchar(128) NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `username` varchar(150) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `email` varchar(254) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `date_joined` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_user`
--

LOCK TABLES `auth_user` WRITE;
/*!40000 ALTER TABLE `auth_user` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_user_groups`
--

DROP TABLE IF EXISTS `auth_user_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_user_groups` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `group_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_user_groups_user_id_group_id_94350c0c_uniq` (`user_id`,`group_id`),
  KEY `auth_user_groups_group_id_97559544_fk_auth_group_id` (`group_id`),
  CONSTRAINT `auth_user_groups_group_id_97559544_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`),
  CONSTRAINT `auth_user_groups_user_id_6a12ed8b_fk_auth_user_id` FOREIGN KEY (`user_id`) REFERENCES `auth_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_user_groups`
--

LOCK TABLES `auth_user_groups` WRITE;
/*!40000 ALTER TABLE `auth_user_groups` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_user_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_user_user_permissions`
--

DROP TABLE IF EXISTS `auth_user_user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_user_user_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_user_user_permissions_user_id_permission_id_14a6b632_uniq` (`user_id`,`permission_id`),
  KEY `auth_user_user_permi_permission_id_1fbb5f2c_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_user_user_permi_permission_id_1fbb5f2c_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_user_user_permissions_user_id_a95ead1b_fk_auth_user_id` FOREIGN KEY (`user_id`) REFERENCES `auth_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_user_user_permissions`
--

LOCK TABLES `auth_user_user_permissions` WRITE;
/*!40000 ALTER TABLE `auth_user_user_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_user_user_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `card_detail`
--

DROP TABLE IF EXISTS `card_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `card_detail` (
  `event_ID` varchar(8) NOT NULL,
  `is_second_yellow` tinyint(1) NOT NULL DEFAULT '0',
  `reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`event_ID`),
  CONSTRAINT `card_detail_ibfk_1` FOREIGN KEY (`event_ID`) REFERENCES `match_event` (`event_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `card_detail`
--

LOCK TABLES `card_detail` WRITE;
/*!40000 ALTER TABLE `card_detail` DISABLE KEYS */;
/*!40000 ALTER TABLE `card_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coach`
--

DROP TABLE IF EXISTS `coach`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coach` (
  `user_ID` varchar(8) NOT NULL,
  `preferred_formation` varchar(20) DEFAULT NULL,
  `win_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `team_ID` varchar(8) NOT NULL,
  PRIMARY KEY (`user_ID`),
  UNIQUE KEY `team_ID` (`team_ID`),
  CONSTRAINT `coach_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `coach_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE RESTRICT,
  CONSTRAINT `coach_chk_1` CHECK (((`win_rate` >= 0.00) and (`win_rate` <= 100.00)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coach`
--

LOCK TABLES `coach` WRITE;
/*!40000 ALTER TABLE `coach` DISABLE KEYS */;
INSERT INTO `coach` VALUES ('COC00001','4-2-3-1',65.50,'TEAM0001'),('COC00002','4-3-3',58.20,'TEAM0002'),('COC00003','4-3-3',52.30,'TEAM0003'),('COC00004','3-5-2',48.90,'TEAM0004'),('COC00005','4-2-3-1',55.40,'TEAM0005'),('COC00006','4-3-3',72.80,'TEAM0006'),('COC00007','4-3-3',68.10,'TEAM0007'),('COC00008','4-2-3-1',54.60,'TEAM0008');
/*!40000 ALTER TABLE `coach` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_admin_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext,
  `object_repr` varchar(200) NOT NULL,
  `action_flag` smallint unsigned NOT NULL,
  `change_message` longtext NOT NULL,
  `content_type_id` int DEFAULT NULL,
  `user_id` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_auth_user_id` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_auth_user_id` FOREIGN KEY (`user_id`) REFERENCES `auth_user` (`id`),
  CONSTRAINT `django_admin_log_chk_1` CHECK ((`action_flag` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_admin_log`
--

LOCK TABLES `django_admin_log` WRITE;
/*!40000 ALTER TABLE `django_admin_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_admin_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_content_type` (
  `id` int NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) NOT NULL,
  `model` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_content_type`
--

LOCK TABLES `django_content_type` WRITE;
/*!40000 ALTER TABLE `django_content_type` DISABLE KEYS */;
INSERT INTO `django_content_type` VALUES (1,'admin','logentry'),(3,'auth','group'),(2,'auth','permission'),(4,'auth','user'),(5,'contenttypes','contenttype'),(6,'sessions','session');
/*!40000 ALTER TABLE `django_content_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `app` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_migrations`
--

LOCK TABLES `django_migrations` WRITE;
/*!40000 ALTER TABLE `django_migrations` DISABLE KEYS */;
INSERT INTO `django_migrations` VALUES (1,'contenttypes','0001_initial','2025-12-08 23:01:18.686472'),(2,'auth','0001_initial','2025-12-08 23:01:19.564727'),(3,'admin','0001_initial','2025-12-08 23:01:19.791059'),(4,'admin','0002_logentry_remove_auto_add','2025-12-08 23:01:19.803338'),(5,'admin','0003_logentry_add_action_flag_choices','2025-12-08 23:01:19.816549'),(6,'contenttypes','0002_remove_content_type_name','2025-12-08 23:01:19.958908'),(7,'auth','0002_alter_permission_name_max_length','2025-12-08 23:01:20.038067'),(8,'auth','0003_alter_user_email_max_length','2025-12-08 23:01:20.066277'),(9,'auth','0004_alter_user_username_opts','2025-12-08 23:01:20.095100'),(10,'auth','0005_alter_user_last_login_null','2025-12-08 23:01:20.166337'),(11,'auth','0006_require_contenttypes_0002','2025-12-08 23:01:20.172471'),(12,'auth','0007_alter_validators_add_error_messages','2025-12-08 23:01:20.185014'),(13,'auth','0008_alter_user_username_max_length','2025-12-08 23:01:20.269759'),(14,'auth','0009_alter_user_last_name_max_length','2025-12-08 23:01:20.365630'),(15,'auth','0010_alter_group_name_max_length','2025-12-08 23:01:20.390398'),(16,'auth','0011_update_proxy_permissions','2025-12-08 23:01:20.404739'),(17,'auth','0012_alter_user_first_name_max_length','2025-12-08 23:01:20.495615'),(18,'sessions','0001_initial','2025-12-08 23:01:20.555250');
/*!40000 ALTER TABLE `django_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `django_session` (
  `session_key` varchar(40) NOT NULL,
  `session_data` longtext NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_session`
--

LOCK TABLES `django_session` WRITE;
/*!40000 ALTER TABLE `django_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `free_agents`
--

DROP TABLE IF EXISTS `free_agents`;
/*!50001 DROP VIEW IF EXISTS `free_agents`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `free_agents` AS SELECT 
 1 AS `player_ID`,
 1 AS `user_name`,
 1 AS `position`,
 1 AS `age`,
 1 AS `nationality`,
 1 AS `market_value`,
 1 AS `overall_rating`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `goal_detail`
--

DROP TABLE IF EXISTS `goal_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `goal_detail` (
  `event_ID` varchar(8) NOT NULL,
  `assist_player_ID` varchar(8) DEFAULT NULL,
  `is_own_goal` tinyint(1) NOT NULL DEFAULT '0',
  `is_penalty` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`event_ID`),
  KEY `assist_player_ID` (`assist_player_ID`),
  CONSTRAINT `goal_detail_ibfk_1` FOREIGN KEY (`event_ID`) REFERENCES `match_event` (`event_ID`) ON DELETE CASCADE,
  CONSTRAINT `goal_detail_ibfk_2` FOREIGN KEY (`assist_player_ID`) REFERENCES `player` (`user_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `goal_detail`
--

LOCK TABLES `goal_detail` WRITE;
/*!40000 ALTER TABLE `goal_detail` DISABLE KEYS */;
/*!40000 ALTER TABLE `goal_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `injured_players`
--

DROP TABLE IF EXISTS `injured_players`;
/*!50001 DROP VIEW IF EXISTS `injured_players`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `injured_players` AS SELECT 
 1 AS `player_ID`,
 1 AS `user_name`,
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `severity`,
 1 AS `injury_date`,
 1 AS `expected_recovery_date`,
 1 AS `body_part`,
 1 AS `days_until_recovery`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `injury_detail`
--

DROP TABLE IF EXISTS `injury_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `injury_detail` (
  `event_ID` varchar(8) NOT NULL,
  `severity` enum('minor','moderate','severe') NOT NULL,
  `recovery_days` int NOT NULL,
  `body_part` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`event_ID`),
  CONSTRAINT `injury_detail_ibfk_1` FOREIGN KEY (`event_ID`) REFERENCES `match_event` (`event_ID`) ON DELETE CASCADE,
  CONSTRAINT `injury_detail_chk_1` CHECK ((`recovery_days` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `injury_detail`
--

LOCK TABLES `injury_detail` WRITE;
/*!40000 ALTER TABLE `injury_detail` DISABLE KEYS */;
/*!40000 ALTER TABLE `injury_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `league`
--

DROP TABLE IF EXISTS `league`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `league` (
  `league_ID` varchar(8) NOT NULL,
  `name` varchar(100) NOT NULL,
  `country` varchar(50) NOT NULL,
  `season` varchar(10) NOT NULL,
  `current_week` int NOT NULL DEFAULT '0',
  `current_day` int NOT NULL,
  `current_month` int NOT NULL,
  `current_year` int NOT NULL,
  `start_day` int NOT NULL,
  `start_month` int NOT NULL,
  `start_year` int NOT NULL,
  `end_day` int DEFAULT NULL,
  `end_month` int DEFAULT NULL,
  `end_year` int DEFAULT NULL,
  `is_transfer_window_open` tinyint(1) NOT NULL DEFAULT '0',
  `is_started` tinyint(1) NOT NULL DEFAULT '0',
  `is_finished` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`league_ID`),
  UNIQUE KEY `name` (`name`),
  CONSTRAINT `league_chk_1` CHECK ((`current_week` >= 0)),
  CONSTRAINT `league_chk_2` CHECK (((`start_day` > 0) and (`start_day` <= 31))),
  CONSTRAINT `league_chk_3` CHECK (((`start_month` > 0) and (`start_month` <= 12))),
  CONSTRAINT `league_chk_4` CHECK ((`start_year` > 2000))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `league`
--

LOCK TABLES `league` WRITE;
/*!40000 ALTER TABLE `league` DISABLE KEYS */;
INSERT INTO `league` VALUES ('LIG00001','TÃ¼rkiye SÃ¼per Lig','Turkey','2025-2026',1,9,12,2025,9,12,2025,15,5,2026,0,1,0),('LIG00002','Premier League','England','2025-2026',0,9,12,2025,9,12,2025,15,5,2026,1,0,0);
/*!40000 ALTER TABLE `league` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `league_standings`
--

DROP TABLE IF EXISTS `league_standings`;
/*!50001 DROP VIEW IF EXISTS `league_standings`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `league_standings` AS SELECT 
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `league_ID`,
 1 AS `season`,
 1 AS `matches_played`,
 1 AS `wins`,
 1 AS `draws`,
 1 AS `losses`,
 1 AS `goals_for`,
 1 AS `goals_against`,
 1 AS `goal_difference`,
 1 AS `points`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `market_listing`
--

DROP TABLE IF EXISTS `market_listing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `market_listing` (
  `listing_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `seller_team_ID` varchar(8) DEFAULT NULL,
  `asking_price` decimal(15,2) NOT NULL,
  `listed_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`listing_ID`),
  UNIQUE KEY `player_ID` (`player_ID`),
  KEY `seller_team_ID` (`seller_team_ID`),
  CONSTRAINT `market_listing_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `market_listing_ibfk_2` FOREIGN KEY (`seller_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE SET NULL,
  CONSTRAINT `market_listing_chk_1` CHECK ((`asking_price` >= 0.00))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `market_listing`
--

LOCK TABLES `market_listing` WRITE;
/*!40000 ALTER TABLE `market_listing` DISABLE KEYS */;
INSERT INTO `market_listing` VALUES ('MKT00001','PLY00081',NULL,12000000.00,'2025-12-01',1),('MKT00002','PLY00082',NULL,3000000.00,'2025-12-01',1),('MKT00003','PLY00083',NULL,500000.00,'2025-12-01',1),('MKT00004','PLY00084',NULL,15000000.00,'2025-12-01',1),('MKT00005','PLY00085',NULL,35000000.00,'2025-12-01',1),('MKT00006','PLY00086',NULL,5000000.00,'2025-12-01',1),('MKT00007','PLY00087',NULL,12000000.00,'2025-12-01',1),('MKT00008','PLY00088',NULL,8000000.00,'2025-12-01',1),('MKT00009','PLY00089',NULL,10000000.00,'2025-12-01',1),('MKT00010','PLY00090',NULL,25000000.00,'2025-12-01',1);
/*!40000 ALTER TABLE `market_listing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `match`
--

DROP TABLE IF EXISTS `match`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match` (
  `match_ID` varchar(8) NOT NULL,
  `league_ID` varchar(8) NOT NULL,
  `home_team_ID` varchar(8) NOT NULL,
  `away_team_ID` varchar(8) NOT NULL,
  `referee_ID` varchar(8) DEFAULT NULL,
  `stadium_ID` varchar(8) DEFAULT NULL,
  `match_day` int NOT NULL,
  `match_month` int NOT NULL,
  `match_year` int NOT NULL,
  `match_week` int NOT NULL,
  `home_score` int NOT NULL DEFAULT '0',
  `away_score` int NOT NULL DEFAULT '0',
  `status` enum('scheduled','lineup_pending','ready','in_progress','completed') NOT NULL DEFAULT 'scheduled',
  `home_lineup_submitted` tinyint(1) NOT NULL DEFAULT '0',
  `away_lineup_submitted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`match_ID`),
  KEY `league_ID` (`league_ID`),
  KEY `home_team_ID` (`home_team_ID`),
  KEY `away_team_ID` (`away_team_ID`),
  KEY `referee_ID` (`referee_ID`),
  KEY `stadium_ID` (`stadium_ID`),
  CONSTRAINT `match_ibfk_1` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE RESTRICT,
  CONSTRAINT `match_ibfk_2` FOREIGN KEY (`home_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE RESTRICT,
  CONSTRAINT `match_ibfk_3` FOREIGN KEY (`away_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE RESTRICT,
  CONSTRAINT `match_ibfk_4` FOREIGN KEY (`referee_ID`) REFERENCES `referee` (`user_ID`) ON DELETE SET NULL,
  CONSTRAINT `match_ibfk_5` FOREIGN KEY (`stadium_ID`) REFERENCES `stadium` (`stadium_ID`) ON DELETE SET NULL,
  CONSTRAINT `match_chk_1` CHECK ((`home_team_ID` <> `away_team_ID`)),
  CONSTRAINT `match_chk_2` CHECK ((`home_score` >= 0)),
  CONSTRAINT `match_chk_3` CHECK ((`away_score` >= 0)),
  CONSTRAINT `match_chk_4` CHECK (((`match_day` > 0) and (`match_day` <= 31))),
  CONSTRAINT `match_chk_5` CHECK (((`match_month` > 0) and (`match_month` <= 12))),
  CONSTRAINT `match_chk_6` CHECK ((`match_year` > 2000)),
  CONSTRAINT `match_chk_7` CHECK ((`match_week` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `match`
--

LOCK TABLES `match` WRITE;
/*!40000 ALTER TABLE `match` DISABLE KEYS */;
INSERT INTO `match` VALUES ('15c79462','LIG00001','TEAM0003','TEAM0004',NULL,NULL,9,12,2025,1,0,0,'scheduled',0,0),('3e532829','LIG00001','TEAM0001','TEAM0004',NULL,NULL,16,12,2025,3,0,0,'scheduled',0,0),('4dcd4c90','LIG00001','TEAM0003','TEAM0002',NULL,NULL,15,12,2025,3,0,0,'scheduled',0,0),('6b3be192','LIG00001','TEAM0002','TEAM0004',NULL,NULL,13,12,2025,2,0,0,'scheduled',0,0),('bbd409d1','LIG00001','TEAM0002','TEAM0001',NULL,NULL,10,12,2025,1,0,0,'scheduled',0,0),('f02847cd','LIG00001','TEAM0001','TEAM0003',NULL,NULL,12,12,2025,2,0,0,'scheduled',0,0);
/*!40000 ALTER TABLE `match` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `match_event`
--

DROP TABLE IF EXISTS `match_event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match_event` (
  `event_ID` varchar(8) NOT NULL,
  `match_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `event_type` enum('goal','assist','yellow_card','red_card','injury','substitution_in','substitution_out','save','foul') NOT NULL,
  `event_minute` int NOT NULL,
  `description` text,
  `created_by_referee_ID` varchar(8) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_ID`),
  KEY `match_ID` (`match_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `created_by_referee_ID` (`created_by_referee_ID`),
  CONSTRAINT `match_event_ibfk_1` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_event_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_event_ibfk_3` FOREIGN KEY (`created_by_referee_ID`) REFERENCES `referee` (`user_ID`) ON DELETE RESTRICT,
  CONSTRAINT `match_event_chk_1` CHECK (((`event_minute` >= 0) and (`event_minute` <= 120)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `match_event`
--

LOCK TABLES `match_event` WRITE;
/*!40000 ALTER TABLE `match_event` DISABLE KEYS */;
/*!40000 ALTER TABLE `match_event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `match_roster`
--

DROP TABLE IF EXISTS `match_roster`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match_roster` (
  `roster_ID` varchar(8) NOT NULL,
  `match_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `team_ID` varchar(8) NOT NULL,
  `is_starting` tinyint(1) NOT NULL DEFAULT '1',
  `is_substitute` tinyint(1) NOT NULL DEFAULT '0',
  `minute_in` int DEFAULT NULL,
  `minute_out` int DEFAULT NULL,
  PRIMARY KEY (`roster_ID`),
  UNIQUE KEY `match_ID` (`match_ID`,`player_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `team_ID` (`team_ID`),
  CONSTRAINT `match_roster_ibfk_1` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_roster_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_roster_ibfk_3` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_roster_chk_1` CHECK (((`minute_in` is null) or ((`minute_in` >= 0) and (`minute_in` <= 90)))),
  CONSTRAINT `match_roster_chk_2` CHECK (((`minute_out` is null) or ((`minute_out` >= 0) and (`minute_out` <= 90))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `match_roster`
--

LOCK TABLES `match_roster` WRITE;
/*!40000 ALTER TABLE `match_roster` DISABLE KEYS */;
/*!40000 ALTER TABLE `match_roster` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_approval`
--

DROP TABLE IF EXISTS `medical_approval`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_approval` (
  `approval_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `match_ID` varchar(8) NOT NULL,
  `coach_ID` varchar(8) NOT NULL,
  `medical_staff_ID` varchar(8) DEFAULT NULL,
  `requested_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `notes` text,
  PRIMARY KEY (`approval_ID`),
  UNIQUE KEY `player_ID` (`player_ID`,`match_ID`),
  KEY `match_ID` (`match_ID`),
  KEY `coach_ID` (`coach_ID`),
  KEY `medical_staff_ID` (`medical_staff_ID`),
  CONSTRAINT `medical_approval_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_ibfk_2` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_ibfk_3` FOREIGN KEY (`coach_ID`) REFERENCES `coach` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_ibfk_4` FOREIGN KEY (`medical_staff_ID`) REFERENCES `medical_staff` (`user_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_approval`
--

LOCK TABLES `medical_approval` WRITE;
/*!40000 ALTER TABLE `medical_approval` DISABLE KEYS */;
/*!40000 ALTER TABLE `medical_approval` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_staff`
--

DROP TABLE IF EXISTS `medical_staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_staff` (
  `user_ID` varchar(8) NOT NULL,
  `years_of_experience` int NOT NULL DEFAULT '0',
  `specialization` varchar(100) DEFAULT NULL,
  `team_ID` varchar(8) NOT NULL,
  PRIMARY KEY (`user_ID`),
  UNIQUE KEY `team_ID` (`team_ID`),
  CONSTRAINT `medical_staff_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_staff_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE RESTRICT,
  CONSTRAINT `medical_staff_chk_1` CHECK ((`years_of_experience` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_staff`
--

LOCK TABLES `medical_staff` WRITE;
/*!40000 ALTER TABLE `medical_staff` DISABLE KEYS */;
INSERT INTO `medical_staff` VALUES ('MED00001',15,'Sports Medicine','TEAM0001'),('MED00002',12,'Orthopedics','TEAM0002'),('MED00003',10,'Sports Medicine','TEAM0003'),('MED00004',8,'Physical Therapy','TEAM0004'),('MED00005',18,'Sports Medicine','TEAM0005'),('MED00006',14,'Orthopedics','TEAM0006'),('MED00007',16,'Sports Medicine','TEAM0007'),('MED00008',11,'Physical Therapy','TEAM0008');
/*!40000 ALTER TABLE `medical_staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_treatment`
--

DROP TABLE IF EXISTS `medical_treatment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_treatment` (
  `treatment_ID` varchar(8) NOT NULL,
  `injury_ID` varchar(8) NOT NULL,
  `medical_staff_ID` varchar(8) NOT NULL,
  `treatment_date` date NOT NULL,
  `days_reduced` int NOT NULL,
  `notes` text,
  PRIMARY KEY (`treatment_ID`),
  KEY `injury_ID` (`injury_ID`),
  KEY `medical_staff_ID` (`medical_staff_ID`),
  CONSTRAINT `medical_treatment_ibfk_1` FOREIGN KEY (`injury_ID`) REFERENCES `player_injury` (`injury_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_treatment_ibfk_2` FOREIGN KEY (`medical_staff_ID`) REFERENCES `medical_staff` (`user_ID`) ON DELETE RESTRICT,
  CONSTRAINT `medical_treatment_chk_1` CHECK ((`days_reduced` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_treatment`
--

LOCK TABLES `medical_treatment` WRITE;
/*!40000 ALTER TABLE `medical_treatment` DISABLE KEYS */;
/*!40000 ALTER TABLE `medical_treatment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player`
--

DROP TABLE IF EXISTS `player`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player` (
  `user_ID` varchar(8) NOT NULL,
  `position` varchar(30) NOT NULL,
  `height` int DEFAULT NULL,
  `weight` int DEFAULT NULL,
  `age` int NOT NULL,
  `nationality` varchar(50) NOT NULL,
  `market_value` decimal(15,2) NOT NULL DEFAULT '100000.00',
  `overall_rating` decimal(5,2) NOT NULL DEFAULT '50.00',
  PRIMARY KEY (`user_ID`),
  CONSTRAINT `player_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_chk_1` CHECK (((`height` is null) or (`height` > 0))),
  CONSTRAINT `player_chk_2` CHECK (((`weight` is null) or (`weight` > 0))),
  CONSTRAINT `player_chk_3` CHECK ((`age` >= 16)),
  CONSTRAINT `player_chk_4` CHECK ((`market_value` >= 0.00)),
  CONSTRAINT `player_chk_5` CHECK (((`overall_rating` >= 0.00) and (`overall_rating` <= 100.00)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player`
--

LOCK TABLES `player` WRITE;
/*!40000 ALTER TABLE `player` DISABLE KEYS */;
INSERT INTO `player` VALUES ('PLY00001','GK',190,85,38,'Uruguay',2000000.00,82.00),('PLY00002','DF',187,82,28,'Colombia',15000000.00,83.00),('PLY00003','DF',186,80,29,'Turkey',12000000.00,81.00),('PLY00004','MF',169,61,37,'Belgium',5000000.00,82.00),('PLY00005','MF',168,65,28,'Uruguay',20000000.00,84.00),('PLY00006','FW',175,68,25,'Turkey',25000000.00,82.00),('PLY00007','FW',181,75,31,'Argentina',18000000.00,85.00),('PLY00008','FW',176,70,24,'Turkey',15000000.00,80.00),('PLY00009','DF',185,78,30,'Turkey',8000000.00,79.00),('PLY00010','MF',180,74,32,'Portugal',10000000.00,81.00),('PLY00011','GK',188,82,29,'Croatia',20000000.00,85.00),('PLY00012','DF',189,84,28,'Turkey',22000000.00,82.00),('PLY00013','DF',179,73,25,'Turkey',35000000.00,84.00),('PLY00014','MF',177,70,24,'Turkey',12000000.00,78.00),('PLY00015','MF',178,72,25,'Poland',25000000.00,83.00),('PLY00016','MF',181,75,35,'Serbia',8000000.00,83.00),('PLY00017','FW',193,85,38,'Bosnia',5000000.00,82.00),('PLY00018','MF',177,71,29,'Turkey',15000000.00,81.00),('PLY00019','DF',184,77,26,'Nigeria',18000000.00,80.00),('PLY00020','DF',186,79,23,'Netherlands',14000000.00,79.00),('PLY00021','GK',192,88,35,'Turkey',4000000.00,80.00),('PLY00022','DF',183,76,23,'Turkey',8000000.00,76.00),('PLY00023','DF',187,82,33,'Brazil',5000000.00,79.00),('PLY00024','DF',188,80,34,'Morocco',4000000.00,78.00),('PLY00025','MF',184,76,25,'Portugal',15000000.00,79.00),('PLY00026','MF',180,73,32,'Algeria',6000000.00,78.00),('PLY00027','FW',185,78,34,'Italy',8000000.00,82.00),('PLY00028','FW',175,68,19,'Turkey',20000000.00,77.00),('PLY00029','DF',178,74,30,'DR Congo',3000000.00,75.00),('PLY00030','MF',180,75,31,'England',5000000.00,76.00),('PLY00031','GK',191,84,28,'Turkey',25000000.00,83.00),('PLY00032','DF',187,80,31,'Netherlands',3000000.00,74.00),('PLY00033','DF',190,83,27,'Qatar',2000000.00,73.00),('PLY00034','MF',186,79,30,'Turkey',5000000.00,77.00),('PLY00035','MF',175,68,28,'North Macedonia',8000000.00,78.00),('PLY00036','MF',182,76,31,'Greece',6000000.00,77.00),('PLY00037','FW',201,90,30,'Nigeria',12000000.00,78.00),('PLY00038','FW',179,72,30,'Egypt',7000000.00,76.00),('PLY00039','DF',180,75,34,'Brazil',2000000.00,73.00),('PLY00040','MF',183,77,28,'Turkey',5000000.00,75.00),('PLY00041','GK',190,85,28,'Cameroon',40000000.00,84.00),('PLY00042','DF',175,72,26,'Argentina',55000000.00,85.00),('PLY00043','DF',191,84,31,'France',25000000.00,83.00),('PLY00044','DF',181,75,29,'England',30000000.00,82.00),('PLY00045','MF',179,69,30,'Portugal',70000000.00,88.00),('PLY00046','MF',185,80,32,'Brazil',20000000.00,83.00),('PLY00047','FW',185,70,27,'England',75000000.00,86.00),('PLY00048','FW',191,83,21,'Denmark',60000000.00,82.00),('PLY00049','FW',176,68,24,'Brazil',35000000.00,79.00),('PLY00050','MF',181,72,25,'England',40000000.00,82.00),('PLY00051','GK',188,86,31,'Brazil',45000000.00,88.00),('PLY00052','DF',187,82,27,'Portugal',75000000.00,88.00),('PLY00053','DF',188,80,30,'England',45000000.00,85.00),('PLY00054','DF',183,76,34,'England',15000000.00,82.00),('PLY00055','MF',191,82,28,'Spain',120000000.00,91.00),('PLY00056','MF',181,70,33,'Belgium',55000000.00,90.00),('PLY00057','MF',171,69,24,'England',110000000.00,88.00),('PLY00058','FW',194,88,24,'Norway',180000000.00,92.00),('PLY00059','MF',173,64,30,'Portugal',70000000.00,87.00),('PLY00060','FW',180,76,29,'England',55000000.00,84.00),('PLY00061','GK',191,91,32,'Brazil',40000000.00,89.00),('PLY00062','DF',193,92,33,'Netherlands',40000000.00,88.00),('PLY00063','DF',175,69,26,'England',80000000.00,87.00),('PLY00064','DF',178,74,30,'Scotland',35000000.00,85.00),('PLY00065','MF',176,70,25,'Argentina',90000000.00,86.00),('PLY00066','MF',186,76,24,'Hungary',70000000.00,84.00),('PLY00067','FW',175,71,32,'Egypt',80000000.00,89.00),('PLY00068','FW',187,81,25,'Uruguay',70000000.00,85.00),('PLY00069','FW',178,72,28,'Colombia',75000000.00,86.00),('PLY00070','FW',189,79,25,'Netherlands',55000000.00,83.00),('PLY00071','GK',197,92,27,'Spain',25000000.00,81.00),('PLY00072','DF',180,75,24,'England',55000000.00,84.00),('PLY00073','DF',190,84,23,'France',65000000.00,83.00),('PLY00074','DF',172,66,26,'Spain',30000000.00,80.00),('PLY00075','MF',180,73,24,'Argentina',90000000.00,86.00),('PLY00076','MF',180,72,23,'Ecuador',100000000.00,85.00),('PLY00077','MF',188,74,22,'England',100000000.00,86.00),('PLY00078','FW',183,75,23,'Senegal',60000000.00,82.00),('PLY00079','FW',170,69,30,'England',30000000.00,82.00),('PLY00080','FW',180,72,22,'England',40000000.00,80.00),('PLY00081','MF',180,74,27,'Turkey',12000000.00,78.00),('PLY00082','FW',183,79,33,'Turkey',3000000.00,74.00),('PLY00083','MF',177,72,37,'Turkey',500000.00,65.00),('PLY00084','MF',186,82,30,'Germany',15000000.00,80.00),('PLY00085','MF',178,74,31,'Turkey',35000000.00,84.00),('PLY00086','MF',175,68,32,'England',5000000.00,73.00),('PLY00087','FW',178,78,30,'Netherlands',12000000.00,80.00),('PLY00088','MF',188,75,28,'England',8000000.00,72.00),('PLY00089','FW',180,74,32,'Ivory Coast',10000000.00,78.00),('PLY00090','MF',188,79,29,'France',25000000.00,82.00);
/*!40000 ALTER TABLE `player` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player_card_status`
--

DROP TABLE IF EXISTS `player_card_status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player_card_status` (
  `status_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `league_ID` varchar(8) NOT NULL,
  `season` varchar(10) NOT NULL,
  `yellow_cards` int NOT NULL DEFAULT '0',
  `red_cards` int NOT NULL DEFAULT '0',
  `suspension_matches_remaining` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`status_ID`),
  UNIQUE KEY `player_ID` (`player_ID`,`league_ID`,`season`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `player_card_status_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_card_status_ibfk_2` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_card_status_chk_1` CHECK ((`yellow_cards` >= 0)),
  CONSTRAINT `player_card_status_chk_2` CHECK ((`red_cards` >= 0)),
  CONSTRAINT `player_card_status_chk_3` CHECK ((`suspension_matches_remaining` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player_card_status`
--

LOCK TABLES `player_card_status` WRITE;
/*!40000 ALTER TABLE `player_card_status` DISABLE KEYS */;
/*!40000 ALTER TABLE `player_card_status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player_contract`
--

DROP TABLE IF EXISTS `player_contract`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player_contract` (
  `contract_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `team_ID` varchar(8) NOT NULL,
  `jersey_number` int NOT NULL,
  `wage` decimal(12,2) NOT NULL,
  `contract_start_date` date NOT NULL,
  `contract_end_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`contract_ID`),
  UNIQUE KEY `player_ID` (`player_ID`),
  UNIQUE KEY `team_ID` (`team_ID`,`jersey_number`),
  CONSTRAINT `player_contract_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_contract_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE RESTRICT,
  CONSTRAINT `player_contract_chk_1` CHECK (((`jersey_number` >= 1) and (`jersey_number` <= 99))),
  CONSTRAINT `player_contract_chk_2` CHECK ((`wage` >= 0.00)),
  CONSTRAINT `player_contract_chk_3` CHECK ((`contract_end_date` > `contract_start_date`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player_contract`
--

LOCK TABLES `player_contract` WRITE;
/*!40000 ALTER TABLE `player_contract` DISABLE KEYS */;
INSERT INTO `player_contract` VALUES ('CON00001','PLY00001','TEAM0001',1,500000.00,'2025-01-01','2026-06-30',1),('CON00002','PLY00002','TEAM0001',4,600000.00,'2025-01-01','2027-06-30',1),('CON00003','PLY00003','TEAM0001',5,400000.00,'2025-01-01','2026-06-30',1),('CON00004','PLY00004','TEAM0001',10,550000.00,'2025-01-01','2026-06-30',1),('CON00005','PLY00005','TEAM0001',8,600000.00,'2025-01-01','2027-06-30',1),('CON00006','PLY00006','TEAM0001',11,500000.00,'2025-01-01','2028-06-30',1),('CON00007','PLY00007','TEAM0001',9,700000.00,'2025-01-01','2026-06-30',1),('CON00008','PLY00008','TEAM0001',7,450000.00,'2025-01-01','2028-06-30',1),('CON00009','PLY00009','TEAM0001',3,350000.00,'2025-01-01','2027-06-30',1),('CON00010','PLY00010','TEAM0001',6,400000.00,'2025-01-01','2026-06-30',1),('CON00011','PLY00011','TEAM0002',1,600000.00,'2025-01-01','2028-06-30',1),('CON00012','PLY00012','TEAM0002',4,550000.00,'2025-01-01','2027-06-30',1),('CON00013','PLY00013','TEAM0002',3,650000.00,'2025-01-01','2028-06-30',1),('CON00014','PLY00014','TEAM0002',6,300000.00,'2025-01-01','2027-06-30',1),('CON00015','PLY00015','TEAM0002',10,550000.00,'2025-01-01','2027-06-30',1),('CON00016','PLY00016','TEAM0002',7,500000.00,'2025-01-01','2026-06-30',1),('CON00017','PLY00017','TEAM0002',9,650000.00,'2025-01-01','2026-06-30',1),('CON00018','PLY00018','TEAM0002',8,450000.00,'2025-01-01','2027-06-30',1),('CON00019','PLY00019','TEAM0002',2,400000.00,'2025-01-01','2027-06-30',1),('CON00020','PLY00020','TEAM0002',5,350000.00,'2025-01-01','2028-06-30',1),('CON00021','PLY00021','TEAM0003',1,400000.00,'2025-01-01','2026-06-30',1),('CON00022','PLY00022','TEAM0003',3,300000.00,'2025-01-01','2028-06-30',1),('CON00023','PLY00023','TEAM0003',4,350000.00,'2025-01-01','2026-06-30',1),('CON00024','PLY00024','TEAM0003',5,300000.00,'2025-01-01','2026-06-30',1),('CON00025','PLY00025','TEAM0003',6,400000.00,'2025-01-01','2027-06-30',1),('CON00026','PLY00026','TEAM0003',7,350000.00,'2025-01-01','2026-06-30',1),('CON00027','PLY00027','TEAM0003',9,500000.00,'2025-01-01','2026-06-30',1),('CON00028','PLY00028','TEAM0003',11,300000.00,'2025-01-01','2028-06-30',1),('CON00029','PLY00029','TEAM0003',2,250000.00,'2025-01-01','2026-06-30',1),('CON00030','PLY00030','TEAM0003',8,280000.00,'2025-01-01','2026-06-30',1),('CON00031','PLY00031','TEAM0004',1,450000.00,'2025-01-01','2027-06-30',1),('CON00032','PLY00032','TEAM0004',4,250000.00,'2025-01-01','2026-06-30',1),('CON00033','PLY00033','TEAM0004',5,200000.00,'2025-01-01','2027-06-30',1),('CON00034','PLY00034','TEAM0004',6,300000.00,'2025-01-01','2027-06-30',1),('CON00035','PLY00035','TEAM0004',10,350000.00,'2025-01-01','2027-06-30',1),('CON00036','PLY00036','TEAM0004',7,320000.00,'2025-01-01','2026-06-30',1),('CON00037','PLY00037','TEAM0004',9,400000.00,'2025-01-01','2026-06-30',1),('CON00038','PLY00038','TEAM0004',11,350000.00,'2025-01-01','2026-06-30',1),('CON00039','PLY00039','TEAM0004',2,180000.00,'2025-01-01','2026-06-30',1),('CON00040','PLY00040','TEAM0004',8,280000.00,'2025-01-01','2027-06-30',1),('CON00041','PLY00041','TEAM0005',1,800000.00,'2025-01-01','2028-06-30',1),('CON00042','PLY00042','TEAM0005',6,900000.00,'2025-01-01','2027-06-30',1),('CON00043','PLY00043','TEAM0005',4,850000.00,'2025-01-01','2026-06-30',1),('CON00044','PLY00044','TEAM0005',3,750000.00,'2025-01-01','2027-06-30',1),('CON00045','PLY00045','TEAM0005',8,1200000.00,'2025-01-01','2027-06-30',1),('CON00046','PLY00046','TEAM0005',18,950000.00,'2025-01-01','2026-06-30',1),('CON00047','PLY00047','TEAM0005',10,1100000.00,'2025-01-01','2028-06-30',1),('CON00048','PLY00048','TEAM0005',9,850000.00,'2025-01-01','2028-06-30',1),('CON00049','PLY00049','TEAM0005',7,750000.00,'2025-01-01','2027-06-30',1),('CON00050','PLY00050','TEAM0005',11,700000.00,'2025-01-01','2028-06-30',1),('CON00051','PLY00051','TEAM0006',1,900000.00,'2025-01-01','2027-06-30',1),('CON00052','PLY00052','TEAM0006',3,1100000.00,'2025-01-01','2027-06-30',1),('CON00053','PLY00053','TEAM0006',5,950000.00,'2025-01-01','2026-06-30',1),('CON00054','PLY00054','TEAM0006',2,750000.00,'2025-01-01','2026-06-30',1),('CON00055','PLY00055','TEAM0006',16,1500000.00,'2025-01-01','2028-06-30',1),('CON00056','PLY00056','TEAM0006',17,1400000.00,'2025-01-01','2026-06-30',1),('CON00057','PLY00057','TEAM0006',47,1200000.00,'2025-01-01','2028-06-30',1),('CON00058','PLY00058','TEAM0006',9,1800000.00,'2025-01-01','2028-06-30',1),('CON00059','PLY00059','TEAM0006',20,1000000.00,'2025-01-01','2027-06-30',1),('CON00060','PLY00060','TEAM0006',10,950000.00,'2025-01-01','2027-06-30',1),('CON00061','PLY00061','TEAM0007',1,1000000.00,'2025-01-01','2027-06-30',1),('CON00062','PLY00062','TEAM0007',4,1100000.00,'2025-01-01','2026-06-30',1),('CON00063','PLY00063','TEAM0007',66,1050000.00,'2025-01-01','2027-06-30',1),('CON00064','PLY00064','TEAM0007',26,850000.00,'2025-01-01','2026-06-30',1),('CON00065','PLY00065','TEAM0007',10,1200000.00,'2025-01-01','2028-06-30',1),('CON00066','PLY00066','TEAM0007',8,950000.00,'2025-01-01','2028-06-30',1),('CON00067','PLY00067','TEAM0007',11,1400000.00,'2025-01-01','2026-06-30',1),('CON00068','PLY00068','TEAM0007',9,1100000.00,'2025-01-01','2028-06-30',1),('CON00069','PLY00069','TEAM0007',7,1000000.00,'2025-01-01','2028-06-30',1),('CON00070','PLY00070','TEAM0007',18,800000.00,'2025-01-01','2028-06-30',1),('CON00071','PLY00071','TEAM0008',1,700000.00,'2025-01-01','2028-06-30',1),('CON00072','PLY00072','TEAM0008',24,900000.00,'2025-01-01','2028-06-30',1),('CON00073','PLY00073','TEAM0008',4,850000.00,'2025-01-01','2028-06-30',1),('CON00074','PLY00074','TEAM0008',3,650000.00,'2025-01-01','2028-06-30',1),('CON00075','PLY00075','TEAM0008',8,1100000.00,'2025-01-01','2028-06-30',1),('CON00076','PLY00076','TEAM0008',25,1050000.00,'2025-01-01','2030-06-30',1),('CON00077','PLY00077','TEAM0008',20,1000000.00,'2025-01-01','2030-06-30',1),('CON00078','PLY00078','TEAM0008',9,700000.00,'2025-01-01','2029-06-30',1),('CON00079','PLY00079','TEAM0008',7,750000.00,'2025-01-01','2027-06-30',1),('CON00080','PLY00080','TEAM0008',11,600000.00,'2025-01-01','2029-06-30',1);
/*!40000 ALTER TABLE `player_contract` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player_injury`
--

DROP TABLE IF EXISTS `player_injury`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player_injury` (
  `injury_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `match_event_ID` varchar(8) DEFAULT NULL,
  `severity` enum('minor','moderate','severe') NOT NULL,
  `injury_date` date NOT NULL,
  `expected_recovery_date` date NOT NULL,
  `actual_recovery_date` date DEFAULT NULL,
  `body_part` varchar(100) DEFAULT NULL,
  `is_recovered` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`injury_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `match_event_ID` (`match_event_ID`),
  CONSTRAINT `player_injury_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_injury_ibfk_2` FOREIGN KEY (`match_event_ID`) REFERENCES `match_event` (`event_ID`) ON DELETE SET NULL,
  CONSTRAINT `player_injury_chk_1` CHECK ((`expected_recovery_date` >= `injury_date`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player_injury`
--

LOCK TABLES `player_injury` WRITE;
/*!40000 ALTER TABLE `player_injury` DISABLE KEYS */;
/*!40000 ALTER TABLE `player_injury` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player_season_stats`
--

DROP TABLE IF EXISTS `player_season_stats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player_season_stats` (
  `stats_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `league_ID` varchar(8) NOT NULL,
  `season` varchar(10) NOT NULL,
  `matches_played` int NOT NULL DEFAULT '0',
  `goals` int NOT NULL DEFAULT '0',
  `assists` int NOT NULL DEFAULT '0',
  `yellow_cards` int NOT NULL DEFAULT '0',
  `red_cards` int NOT NULL DEFAULT '0',
  `minutes_played` int NOT NULL DEFAULT '0',
  `average_rating` decimal(4,2) NOT NULL DEFAULT '0.00',
  PRIMARY KEY (`stats_ID`),
  UNIQUE KEY `player_ID` (`player_ID`,`league_ID`,`season`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `player_season_stats_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_season_stats_ibfk_2` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_season_stats_chk_1` CHECK ((`matches_played` >= 0)),
  CONSTRAINT `player_season_stats_chk_2` CHECK ((`goals` >= 0)),
  CONSTRAINT `player_season_stats_chk_3` CHECK ((`assists` >= 0)),
  CONSTRAINT `player_season_stats_chk_4` CHECK ((`yellow_cards` >= 0)),
  CONSTRAINT `player_season_stats_chk_5` CHECK ((`red_cards` >= 0)),
  CONSTRAINT `player_season_stats_chk_6` CHECK ((`minutes_played` >= 0)),
  CONSTRAINT `player_season_stats_chk_7` CHECK (((`average_rating` >= 0.00) and (`average_rating` <= 10.00)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player_season_stats`
--

LOCK TABLES `player_season_stats` WRITE;
/*!40000 ALTER TABLE `player_season_stats` DISABLE KEYS */;
/*!40000 ALTER TABLE `player_season_stats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `referee`
--

DROP TABLE IF EXISTS `referee`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `referee` (
  `user_ID` varchar(8) NOT NULL,
  `licence_no` varchar(50) NOT NULL,
  `managed_matches` int NOT NULL DEFAULT '0',
  `years_of_experience` int NOT NULL DEFAULT '0',
  `league_ID` varchar(8) NOT NULL,
  PRIMARY KEY (`user_ID`),
  UNIQUE KEY `licence_no` (`licence_no`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `referee_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `referee_ibfk_2` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE RESTRICT,
  CONSTRAINT `referee_chk_1` CHECK ((`managed_matches` >= 0)),
  CONSTRAINT `referee_chk_2` CHECK ((`years_of_experience` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `referee`
--

LOCK TABLES `referee` WRITE;
/*!40000 ALTER TABLE `referee` DISABLE KEYS */;
INSERT INTO `referee` VALUES ('REF00001','TUR-001',450,22,'LIG00001'),('REF00002','TUR-002',280,15,'LIG00001'),('REF00003','TUR-003',180,10,'LIG00001'),('REF00004','ENG-001',520,18,'LIG00002'),('REF00005','ENG-002',410,16,'LIG00002'),('REF00006','ENG-003',320,12,'LIG00002');
/*!40000 ALTER TABLE `referee` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `season_budget`
--

DROP TABLE IF EXISTS `season_budget`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `season_budget` (
  `budget_ID` varchar(8) NOT NULL,
  `team_ID` varchar(8) NOT NULL,
  `season` varchar(10) NOT NULL,
  `base_budget` decimal(15,2) NOT NULL,
  `position_bonus` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_added` decimal(15,2) NOT NULL,
  `added_date` date NOT NULL,
  PRIMARY KEY (`budget_ID`),
  UNIQUE KEY `team_ID` (`team_ID`,`season`),
  CONSTRAINT `season_budget_ibfk_1` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `season_budget`
--

LOCK TABLES `season_budget` WRITE;
/*!40000 ALTER TABLE `season_budget` DISABLE KEYS */;
/*!40000 ALTER TABLE `season_budget` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stadium`
--

DROP TABLE IF EXISTS `stadium`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stadium` (
  `stadium_ID` varchar(8) NOT NULL,
  `name` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `capacity` int NOT NULL,
  PRIMARY KEY (`stadium_ID`),
  CONSTRAINT `stadium_chk_1` CHECK ((`capacity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stadium`
--

LOCK TABLES `stadium` WRITE;
/*!40000 ALTER TABLE `stadium` DISABLE KEYS */;
INSERT INTO `stadium` VALUES ('STD00001','Rams Park','Ä°stanbul',52650),('STD00002','ÅžÃ¼krÃ¼ SaracoÄŸlu','Ä°stanbul',50509),('STD00003','Vodafone Park','Ä°stanbul',41903),('STD00004','Papara Park','Trabzon',40782),('STD00005','Old Trafford','Manchester',74310),('STD00006','Etihad Stadium','Manchester',55017),('STD00007','Anfield','Liverpool',61276),('STD00008','Stamford Bridge','London',41837);
/*!40000 ALTER TABLE `stadium` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `suspended_players`
--

DROP TABLE IF EXISTS `suspended_players`;
/*!50001 DROP VIEW IF EXISTS `suspended_players`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `suspended_players` AS SELECT 
 1 AS `player_ID`,
 1 AS `user_name`,
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `league_ID`,
 1 AS `season`,
 1 AS `yellow_cards`,
 1 AS `red_cards`,
 1 AS `suspension_matches_remaining`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `team`
--

DROP TABLE IF EXISTS `team`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `team` (
  `team_ID` varchar(8) NOT NULL,
  `name` varchar(100) NOT NULL,
  `budget` decimal(15,2) NOT NULL DEFAULT '1000000.00',
  `league_ID` varchar(8) NOT NULL,
  `stadium_ID` varchar(8) DEFAULT NULL,
  PRIMARY KEY (`team_ID`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `stadium_ID` (`stadium_ID`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `team_ibfk_1` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE RESTRICT,
  CONSTRAINT `team_ibfk_2` FOREIGN KEY (`stadium_ID`) REFERENCES `stadium` (`stadium_ID`) ON DELETE SET NULL,
  CONSTRAINT `team_chk_1` CHECK ((`budget` >= 0.00))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `team`
--

LOCK TABLES `team` WRITE;
/*!40000 ALTER TABLE `team` DISABLE KEYS */;
INSERT INTO `team` VALUES ('TEAM0001','Galatasaray',50000000.00,'LIG00001','STD00001'),('TEAM0002','FenerbahÃ§e',45000000.00,'LIG00001','STD00002'),('TEAM0003','BeÅŸiktaÅŸ',35000000.00,'LIG00001','STD00003'),('TEAM0004','Trabzonspor',25000000.00,'LIG00001','STD00004'),('TEAM0005','Manchester United',100000000.00,'LIG00002','STD00005'),('TEAM0006','Manchester City',150000000.00,'LIG00002','STD00006'),('TEAM0007','Liverpool',120000000.00,'LIG00002','STD00007'),('TEAM0008','Chelsea',110000000.00,'LIG00002','STD00008');
/*!40000 ALTER TABLE `team` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `team_squad`
--

DROP TABLE IF EXISTS `team_squad`;
/*!50001 DROP VIEW IF EXISTS `team_squad`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `team_squad` AS SELECT 
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `player_ID`,
 1 AS `player_name`,
 1 AS `position`,
 1 AS `jersey_number`,
 1 AS `wage`,
 1 AS `contract_end_date`,
 1 AS `overall_rating`,
 1 AS `player_status`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `top_scorers`
--

DROP TABLE IF EXISTS `top_scorers`;
/*!50001 DROP VIEW IF EXISTS `top_scorers`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `top_scorers` AS SELECT 
 1 AS `player_ID`,
 1 AS `user_name`,
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `league_ID`,
 1 AS `season`,
 1 AS `goals`,
 1 AS `assists`,
 1 AS `matches_played`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `training_participation`
--

DROP TABLE IF EXISTS `training_participation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `training_participation` (
  `participation_ID` varchar(8) NOT NULL,
  `training_ID` varchar(8) NOT NULL,
  `player_ID` varchar(8) NOT NULL,
  `response` enum('pending','attending','not_attending') NOT NULL DEFAULT 'pending',
  `attended` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`participation_ID`),
  UNIQUE KEY `training_ID` (`training_ID`,`player_ID`),
  KEY `player_ID` (`player_ID`),
  CONSTRAINT `training_participation_ibfk_1` FOREIGN KEY (`training_ID`) REFERENCES `training_session` (`training_ID`) ON DELETE CASCADE,
  CONSTRAINT `training_participation_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`user_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `training_participation`
--

LOCK TABLES `training_participation` WRITE;
/*!40000 ALTER TABLE `training_participation` DISABLE KEYS */;
/*!40000 ALTER TABLE `training_participation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `training_session`
--

DROP TABLE IF EXISTS `training_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `training_session` (
  `training_ID` varchar(8) NOT NULL,
  `team_ID` varchar(8) NOT NULL,
  `coach_ID` varchar(8) NOT NULL,
  `training_type` varchar(50) NOT NULL,
  `training_day` int NOT NULL,
  `training_month` int NOT NULL,
  `training_year` int NOT NULL,
  `duration_minutes` int NOT NULL DEFAULT '90',
  `description` text,
  PRIMARY KEY (`training_ID`),
  KEY `team_ID` (`team_ID`),
  KEY `coach_ID` (`coach_ID`),
  CONSTRAINT `training_session_ibfk_1` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `training_session_ibfk_2` FOREIGN KEY (`coach_ID`) REFERENCES `coach` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `training_session_chk_1` CHECK (((`training_day` > 0) and (`training_day` <= 31))),
  CONSTRAINT `training_session_chk_2` CHECK (((`training_month` > 0) and (`training_month` <= 12))),
  CONSTRAINT `training_session_chk_3` CHECK ((`training_year` > 2000)),
  CONSTRAINT `training_session_chk_4` CHECK ((`duration_minutes` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `training_session`
--

LOCK TABLES `training_session` WRITE;
/*!40000 ALTER TABLE `training_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `training_session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transfer_offer`
--

DROP TABLE IF EXISTS `transfer_offer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transfer_offer` (
  `offer_ID` varchar(8) NOT NULL,
  `listing_ID` varchar(8) NOT NULL,
  `buyer_coach_ID` varchar(8) NOT NULL,
  `offered_price` decimal(15,2) NOT NULL,
  `offered_wage` decimal(12,2) NOT NULL,
  `offered_contract_end_date` date NOT NULL,
  `status` enum('pending','accepted','rejected','cancelled') NOT NULL DEFAULT 'pending',
  `offer_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`offer_ID`),
  KEY `listing_ID` (`listing_ID`),
  KEY `buyer_coach_ID` (`buyer_coach_ID`),
  CONSTRAINT `transfer_offer_ibfk_1` FOREIGN KEY (`listing_ID`) REFERENCES `market_listing` (`listing_ID`) ON DELETE CASCADE,
  CONSTRAINT `transfer_offer_ibfk_2` FOREIGN KEY (`buyer_coach_ID`) REFERENCES `coach` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `transfer_offer_chk_1` CHECK ((`offered_price` >= 0.00)),
  CONSTRAINT `transfer_offer_chk_2` CHECK ((`offered_wage` >= 0.00))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transfer_offer`
--

LOCK TABLES `transfer_offer` WRITE;
/*!40000 ALTER TABLE `transfer_offer` DISABLE KEYS */;
/*!40000 ALTER TABLE `transfer_offer` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `user_ID` varchar(8) NOT NULL,
  `user_name` varchar(50) NOT NULL,
  `password` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `role` enum('player','coach','medical_staff','admin','referee') NOT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_ID`),
  UNIQUE KEY `user_name` (`user_name`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES ('ADM00001','admin','123456','admin@league.com','admin',0,'2025-12-08 23:12:36'),('COC00001','Okan Buruk','123456','coach.gs@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00002','Jose Mourinho','123456','coach.fb@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00003','Giovanni van Bronckhorst','123456','coach.bjk@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00004','Abdullah AvcÄ±','123456','coach.ts@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00005','Erik ten Hag','123456','coach.mu@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00006','Pep Guardiola','123456','coach.mc@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00007','Arne Slot','123456','coach.liv@mail.com','coach',0,'2025-12-08 23:12:36'),('COC00008','Enzo Maresca','123456','coach.che@mail.com','coach',0,'2025-12-08 23:12:36'),('MED00001','Dr. Ahmet YÄ±lmaz','123456','med.gs@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00002','Dr. Mehmet Demir','123456','med.fb@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00003','Dr. Can Ã–ztÃ¼rk','123456','med.bjk@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00004','Dr. Ali Kaya','123456','med.ts@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00005','Dr. John Smith','123456','med.mu@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00006','Dr. David Brown','123456','med.mc@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00007','Dr. James Wilson','123456','med.liv@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('MED00008','Dr. Michael Davis','123456','med.che@mail.com','medical_staff',0,'2025-12-08 23:12:36'),('PLY00001','Fernando Muslera','123456','muslera@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00002','Davinson SÃ¡nchez','123456','sanchez@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00003','AbdÃ¼lkerim BardakcÄ±','123456','bardakci@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00004','Dries Mertens','123456','mertens@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00005','Lucas Torreira','123456','torreira@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00006','Kerem AktÃ¼rkoÄŸlu','123456','kerem@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00007','Mauro Icardi','123456','icardi@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00008','BarÄ±ÅŸ Alper YÄ±lmaz','123456','baris@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00009','Kaan Ayhan','123456','kaan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00010','Sergio Oliveira','123456','oliveira@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00011','Dominik Livakovic','123456','livakovic@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00012','Ã‡aÄŸlar SÃ¶yÃ¼ncÃ¼','123456','soyuncu@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00013','Ferdi KadÄ±oÄŸlu','123456','ferdi@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00014','Ä°smail YÃ¼ksek','123456','ismail@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00015','Sebastian Szymanski','123456','szymanski@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00016','Dusan Tadic','123456','tadic@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00017','Edin Dzeko','123456','dzeko@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00018','Ä°rfan Can Kahveci','123456','irfan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00019','Bright Osayi-Samuel','123456','osayi@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00020','Jayden Oosterwolde','123456','oosterwolde@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00021','Mert GÃ¼nok','123456','gunok@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00022','Tayyip Talha SanuÃ§','123456','sanuc@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00023','Gabriel Paulista','123456','paulista@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00024','Romain Saiss','123456','saiss@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00025','Gedson Fernandes','123456','gedson@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00026','Rachid Ghezzal','123456','ghezzal@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00027','Ciro Immobile','123456','immobile@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00028','Semih KÄ±lÄ±Ã§soy','123456','semih@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00029','Arthur Masuaku','123456','masuaku@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00030','Alex Oxlade-Chamberlain','123456','oxlade@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00031','UÄŸurcan Ã‡akÄ±r','123456','ugurcan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00032','Stefano Denswil','123456','denswil@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00033','Rayyan Baniya','123456','baniya@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00034','Okay YokuÅŸlu','123456','okay@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00035','Enis Bardhi','123456','bardhi@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00036','Anastasios Bakasetas','123456','bakasetas@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00037','Paul Onuachu','123456','onuachu@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00038','Trezeguet','123456','trezeguet@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00039','Bruno Peres','123456','peres@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00040','Dorukhan TokÃ¶z','123456','dorukhan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00041','AndrÃ© Onana','123456','onana@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00042','Lisandro MartÃ­nez','123456','martinez@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00043','RaphaÃ«l Varane','123456','varane@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00044','Luke Shaw','123456','shaw@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00045','Bruno Fernandes','123456','bruno@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00046','Casemiro','123456','casemiro@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00047','Marcus Rashford','123456','rashford@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00048','Rasmus HÃ¸jlund','123456','hojlund@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00049','Antony','123456','antony@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00050','Mason Mount','123456','mount@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00051','Ederson','123456','ederson@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00052','RÃºben Dias','123456','dias@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00053','John Stones','123456','stones@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00054','Kyle Walker','123456','walker@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00055','Rodri','123456','rodri@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00056','Kevin De Bruyne','123456','debruyne@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00057','Phil Foden','123456','foden@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00058','Erling Haaland','123456','haaland@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00059','Bernardo Silva','123456','bernardo@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00060','Jack Grealish','123456','grealish@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00061','Alisson Becker','123456','alisson@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00062','Virgil van Dijk','123456','vandijk@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00063','Trent Alexander-Arnold','123456','trent@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00064','Andrew Robertson','123456','robertson@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00065','Alexis Mac Allister','123456','macallister@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00066','Dominik Szoboszlai','123456','szoboszlai@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00067','Mohamed Salah','123456','salah@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00068','Darwin NÃºÃ±ez','123456','nunez@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00069','Luis DÃ­az','123456','diaz@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00070','Cody Gakpo','123456','gakpo@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00071','Robert SÃ¡nchez','123456','rsanchez@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00072','Reece James','123456','reece@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00073','Wesley Fofana','123456','fofana@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00074','Marc Cucurella','123456','cucurella@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00075','Enzo FernÃ¡ndez','123456','enzo@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00076','MoisÃ©s Caicedo','123456','caicedo@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00077','Cole Palmer','123456','palmer@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00078','Nicolas Jackson','123456','jackson@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00079','Raheem Sterling','123456','sterling@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00080','Noni Madueke','123456','madueke@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00081','Yusuf YazÄ±cÄ±','123456','yazici@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00082','Cenk Tosun','123456','tosun@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00083','Arda Turan','123456','ardaturan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00084','Emre Can','123456','emrecan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00085','Hakan Ã‡alhanoÄŸlu','123456','hakan@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00086','Jesse Lingard','123456','lingard@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00087','Memphis Depay','123456','depay@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00088','Dele Alli','123456','alli@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00089','Wilfried Zaha','123456','zaha@mail.com','player',0,'2025-12-08 23:12:36'),('PLY00090','Adrien Rabiot','123456','rabiot@mail.com','player',0,'2025-12-08 23:12:36'),('REF00001','CÃ¼neyt Ã‡akÄ±r','123456','ref1@mail.com','referee',0,'2025-12-08 23:12:36'),('REF00002','Halil Umut Meler','123456','ref2@mail.com','referee',0,'2025-12-08 23:12:36'),('REF00003','Atilla KaraoÄŸlan','123456','ref3@mail.com','referee',0,'2025-12-08 23:12:36'),('REF00004','Michael Oliver','123456','ref4@mail.com','referee',0,'2025-12-08 23:12:36'),('REF00005','Anthony Taylor','123456','ref5@mail.com','referee',0,'2025-12-08 23:12:36'),('REF00006','Stuart Attwell','123456','ref6@mail.com','referee',0,'2025-12-08 23:12:36');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Final view structure for view `active_market_listings`
--

/*!50001 DROP VIEW IF EXISTS `active_market_listings`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `active_market_listings` AS select `ml`.`listing_ID` AS `listing_ID`,`ml`.`player_ID` AS `player_ID`,`u`.`user_name` AS `player_name`,`p`.`position` AS `position`,`p`.`age` AS `age`,`p`.`nationality` AS `nationality`,`p`.`overall_rating` AS `overall_rating`,`ml`.`asking_price` AS `asking_price`,`ml`.`seller_team_ID` AS `seller_team_ID`,`t`.`name` AS `seller_team_name`,`ml`.`listed_date` AS `listed_date` from (((`market_listing` `ml` join `player` `p` on((`ml`.`player_ID` = `p`.`user_ID`))) join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) left join `team` `t` on((`ml`.`seller_team_ID` = `t`.`team_ID`))) where (`ml`.`is_active` = true) order by `ml`.`listed_date` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `free_agents`
--

/*!50001 DROP VIEW IF EXISTS `free_agents`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `free_agents` AS select `p`.`user_ID` AS `player_ID`,`u`.`user_name` AS `user_name`,`p`.`position` AS `position`,`p`.`age` AS `age`,`p`.`nationality` AS `nationality`,`p`.`market_value` AS `market_value`,`p`.`overall_rating` AS `overall_rating` from (`player` `p` join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) where (`p`.`user_ID` in (select `player_contract`.`player_ID` from `player_contract` where (`player_contract`.`is_active` = true)) is false and (`u`.`is_deleted` = false)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `injured_players`
--

/*!50001 DROP VIEW IF EXISTS `injured_players`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `injured_players` AS select `p`.`user_ID` AS `player_ID`,`u`.`user_name` AS `user_name`,`pc`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`pi`.`severity` AS `severity`,`pi`.`injury_date` AS `injury_date`,`pi`.`expected_recovery_date` AS `expected_recovery_date`,`pi`.`body_part` AS `body_part`,(to_days(`pi`.`expected_recovery_date`) - to_days(curdate())) AS `days_until_recovery` from ((((`player_injury` `pi` join `player` `p` on((`pi`.`player_ID` = `p`.`user_ID`))) join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) left join `player_contract` `pc` on(((`p`.`user_ID` = `pc`.`player_ID`) and (`pc`.`is_active` = true)))) left join `team` `t` on((`pc`.`team_ID` = `t`.`team_ID`))) where (`pi`.`is_recovered` = false) order by `pi`.`expected_recovery_date` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `league_standings`
--

/*!50001 DROP VIEW IF EXISTS `league_standings`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `league_standings` AS select `t`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`t`.`league_ID` AS `league_ID`,`l`.`season` AS `season`,count((case when (`m`.`status` = 'completed') then 1 end)) AS `matches_played`,sum((case when ((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` > `m`.`away_score`)) then 1 when ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` > `m`.`home_score`)) then 1 else 0 end)) AS `wins`,sum((case when ((`m`.`status` = 'completed') and (`m`.`home_score` = `m`.`away_score`)) then 1 else 0 end)) AS `draws`,sum((case when ((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` < `m`.`away_score`)) then 1 when ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` < `m`.`home_score`)) then 1 else 0 end)) AS `losses`,sum((case when (`m`.`home_team_ID` = `t`.`team_ID`) then `m`.`home_score` when (`m`.`away_team_ID` = `t`.`team_ID`) then `m`.`away_score` else 0 end)) AS `goals_for`,sum((case when (`m`.`home_team_ID` = `t`.`team_ID`) then `m`.`away_score` when (`m`.`away_team_ID` = `t`.`team_ID`) then `m`.`home_score` else 0 end)) AS `goals_against`,sum((case when (`m`.`home_team_ID` = `t`.`team_ID`) then (`m`.`home_score` - `m`.`away_score`) when (`m`.`away_team_ID` = `t`.`team_ID`) then (`m`.`away_score` - `m`.`home_score`) else 0 end)) AS `goal_difference`,sum((case when ((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` > `m`.`away_score`)) then 3 when ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` > `m`.`home_score`)) then 3 when ((`m`.`status` = 'completed') and (`m`.`home_score` = `m`.`away_score`)) then 1 else 0 end)) AS `points` from ((`team` `t` join `league` `l` on((`t`.`league_ID` = `l`.`league_ID`))) left join `match` `m` on((((`m`.`home_team_ID` = `t`.`team_ID`) or (`m`.`away_team_ID` = `t`.`team_ID`)) and (`m`.`league_ID` = `l`.`league_ID`)))) group by `t`.`team_ID`,`t`.`name`,`t`.`league_ID`,`l`.`season` order by `points` desc,`goal_difference` desc,`goals_for` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `suspended_players`
--

/*!50001 DROP VIEW IF EXISTS `suspended_players`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `suspended_players` AS select `p`.`user_ID` AS `player_ID`,`u`.`user_name` AS `user_name`,`pc`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`pcs`.`league_ID` AS `league_ID`,`pcs`.`season` AS `season`,`pcs`.`yellow_cards` AS `yellow_cards`,`pcs`.`red_cards` AS `red_cards`,`pcs`.`suspension_matches_remaining` AS `suspension_matches_remaining` from ((((`player_card_status` `pcs` join `player` `p` on((`pcs`.`player_ID` = `p`.`user_ID`))) join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) left join `player_contract` `pc` on(((`p`.`user_ID` = `pc`.`player_ID`) and (`pc`.`is_active` = true)))) left join `team` `t` on((`pc`.`team_ID` = `t`.`team_ID`))) where (`pcs`.`suspension_matches_remaining` > 0) order by `pcs`.`suspension_matches_remaining` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `team_squad`
--

/*!50001 DROP VIEW IF EXISTS `team_squad`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `team_squad` AS select `pc`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`pc`.`player_ID` AS `player_ID`,`u`.`user_name` AS `player_name`,`p`.`position` AS `position`,`pc`.`jersey_number` AS `jersey_number`,`pc`.`wage` AS `wage`,`pc`.`contract_end_date` AS `contract_end_date`,`p`.`overall_rating` AS `overall_rating`,(case when ((`pi`.`injury_ID` is not null) and (`pi`.`is_recovered` = false)) then 'injured' when (`pcs`.`suspension_matches_remaining` > 0) then 'suspended' else 'available' end) AS `player_status` from (((((`player_contract` `pc` join `player` `p` on((`pc`.`player_ID` = `p`.`user_ID`))) join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) join `team` `t` on((`pc`.`team_ID` = `t`.`team_ID`))) left join `player_injury` `pi` on(((`p`.`user_ID` = `pi`.`player_ID`) and (`pi`.`is_recovered` = false)))) left join `player_card_status` `pcs` on(((`p`.`user_ID` = `pcs`.`player_ID`) and (`pcs`.`league_ID` = `t`.`league_ID`) and (`pcs`.`suspension_matches_remaining` > 0)))) where (`pc`.`is_active` = true) order by `t`.`name`,`pc`.`jersey_number` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `top_scorers`
--

/*!50001 DROP VIEW IF EXISTS `top_scorers`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `top_scorers` AS select `p`.`user_ID` AS `player_ID`,`u`.`user_name` AS `user_name`,`pc`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`pss`.`league_ID` AS `league_ID`,`pss`.`season` AS `season`,`pss`.`goals` AS `goals`,`pss`.`assists` AS `assists`,`pss`.`matches_played` AS `matches_played` from ((((`player_season_stats` `pss` join `player` `p` on((`pss`.`player_ID` = `p`.`user_ID`))) join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) left join `player_contract` `pc` on(((`p`.`user_ID` = `pc`.`player_ID`) and (`pc`.`is_active` = true)))) left join `team` `t` on((`pc`.`team_ID` = `t`.`team_ID`))) order by `pss`.`goals` desc,`pss`.`assists` desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-08 23:57:22
