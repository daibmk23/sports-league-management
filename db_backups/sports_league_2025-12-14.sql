-- MySQL dump 10.13  Distrib 8.0.44, for Linux (aarch64)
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
-- Table structure for table `app_state`
/* --
--# copy dump into container (örnek)
-- docker cp db_backups/sports_league_2025-12-14.sql sports_league_db:/tmp/sports_league.sql

# restore inside container
-- docker exec -i sports_league_db sh -c 'mysql -uroot -prootpassword sports_league < /tmp/sports_league.sql'
 */
DROP TABLE IF EXISTS `app_state`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_state` (
  `id` int NOT NULL DEFAULT '1',
  `current_day` int NOT NULL DEFAULT '1',
  `current_month` int NOT NULL DEFAULT '1',
  `current_year` int NOT NULL DEFAULT '2025',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `single_row` CHECK ((`id` = 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `app_state`
--

LOCK TABLES `app_state` WRITE;
/*!40000 ALTER TABLE `app_state` DISABLE KEYS */;
INSERT INTO `app_state` VALUES (1,16,1,2025,'2025-12-14 08:26:05','2025-12-14 12:29:55');
/*!40000 ALTER TABLE `app_state` ENABLE KEYS */;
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
-- Table structure for table `coach`
--

DROP TABLE IF EXISTS `coach`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coach` (
  `coach_ID` varchar(20) NOT NULL,
  `user_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `years_of_experience` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`coach_ID`),
  UNIQUE KEY `user_ID` (`user_ID`),
  UNIQUE KEY `team_ID` (`team_ID`),
  CONSTRAINT `coach_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `coach_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coach`
--

LOCK TABLES `coach` WRITE;
/*!40000 ALTER TABLE `coach` DISABLE KEYS */;
INSERT INTO `coach` VALUES ('COA001','USR_COA001','TEAM001',10,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA002','USR_COA002','TEAM002',15,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA003','USR_COA003','TEAM003',12,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA004','USR_COA004','TEAM004',8,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA005','USR_COA005','TEAM005',25,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA006','USR_COA006','TEAM006',5,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA007','USR_COA007','TEAM007',20,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA008','USR_COA008','TEAM008',18,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('COA5806173A','USR_3DAEB631','TEAMFCBE04',40,'2025-12-14 15:41:31','2025-12-14 15:41:31'),('COAB8145F74','USR_02ABD6FF','TEAMEFF63C',10,'2025-12-14 15:40:59','2025-12-14 15:40:59');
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
INSERT INTO `django_migrations` VALUES (1,'contenttypes','0001_initial','2025-12-14 08:26:07.515279'),(2,'auth','0001_initial','2025-12-14 08:26:07.634918'),(3,'admin','0001_initial','2025-12-14 08:26:07.666318'),(4,'admin','0002_logentry_remove_auto_add','2025-12-14 08:26:07.668920'),(5,'admin','0003_logentry_add_action_flag_choices','2025-12-14 08:26:07.671331'),(6,'contenttypes','0002_remove_content_type_name','2025-12-14 08:26:07.694201'),(7,'auth','0002_alter_permission_name_max_length','2025-12-14 08:26:07.709293'),(8,'auth','0003_alter_user_email_max_length','2025-12-14 08:26:07.715132'),(9,'auth','0004_alter_user_username_opts','2025-12-14 08:26:07.717629'),(10,'auth','0005_alter_user_last_login_null','2025-12-14 08:26:07.730719'),(11,'auth','0006_require_contenttypes_0002','2025-12-14 08:26:07.731876'),(12,'auth','0007_alter_validators_add_error_messages','2025-12-14 08:26:07.734851'),(13,'auth','0008_alter_user_username_max_length','2025-12-14 08:26:07.750577'),(14,'auth','0009_alter_user_last_name_max_length','2025-12-14 08:26:07.765987'),(15,'auth','0010_alter_group_name_max_length','2025-12-14 08:26:07.771632'),(16,'auth','0011_update_proxy_permissions','2025-12-14 08:26:07.774117'),(17,'auth','0012_alter_user_first_name_max_length','2025-12-14 08:26:07.789632'),(18,'sessions','0001_initial','2025-12-14 08:26:07.798879');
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
-- Table structure for table `league`
--

DROP TABLE IF EXISTS `league`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `league` (
  `league_ID` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `country` varchar(100) DEFAULT NULL,
  `season_budget_increase` decimal(15,2) NOT NULL DEFAULT '1000000.00',
  `created_day` int NOT NULL,
  `created_month` int NOT NULL,
  `created_year` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`league_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `league`
--

LOCK TABLES `league` WRITE;
/*!40000 ALTER TABLE `league` DISABLE KEYS */;
INSERT INTO `league` VALUES ('LIG001','Premier League','England',2000000.00,10,1,2025,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('LIG002','La Liga','Spain',1500000.00,10,1,2025,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('LIG1C8FEA','Selam','Ankara',1000000.00,16,1,2025,'2025-12-14 13:46:03','2025-12-14 13:46:03');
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
 1 AS `season_ID`,
 1 AS `wins`,
 1 AS `draws`,
 1 AS `losses`,
 1 AS `goals_for`,
 1 AS `goals_against`,
 1 AS `points`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `market_listing`
--

DROP TABLE IF EXISTS `market_listing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `market_listing` (
  `listing_ID` varchar(20) NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `listing_type` enum('team_sale','free_agent') NOT NULL,
  `listed_by_team_ID` varchar(20) DEFAULT NULL,
  `asking_price` decimal(15,2) NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `listed_day` int NOT NULL,
  `listed_month` int NOT NULL,
  `listed_year` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`listing_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `listed_by_team_ID` (`listed_by_team_ID`),
  CONSTRAINT `market_listing_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE,
  CONSTRAINT `market_listing_ibfk_2` FOREIGN KEY (`listed_by_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `market_listing`
--

LOCK TABLES `market_listing` WRITE;
/*!40000 ALTER TABLE `market_listing` DISABLE KEYS */;
INSERT INTO `market_listing` VALUES ('LST001','PLY049','free_agent',NULL,5000000.00,0,10,1,2025,'2025-12-14 08:26:05','2025-12-14 17:06:44'),('LST002','PLY050','free_agent',NULL,8000000.00,0,10,1,2025,'2025-12-14 08:26:05','2025-12-14 17:11:39'),('LST02810F84','PLY92DD1B99','free_agent',NULL,1163019.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:11:48'),('LST06338DAC','PLYE97BB69D','free_agent',NULL,557755.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST0AA979BB','PLY5FAB0866','free_agent',NULL,713804.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:12:49'),('LST0AD46D46','PLY785B0D7A','free_agent',NULL,606405.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST1175FC60','PLY684B13E6','free_agent',NULL,507147.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST2AFB8607','PLY11EC27F2','free_agent',NULL,642119.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST4E28908D','PLYF167068A','free_agent',NULL,608068.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST50B65ADA','PLY7ED1CBF5','free_agent',NULL,2261164.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:07:43'),('LST6313A869','PLY453707B7','free_agent',NULL,1015593.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:12:13'),('LST66C4F82D','PLY9FAA10C5','free_agent',NULL,526736.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST7530867B','PLY48DF73FB','free_agent',NULL,1714179.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:06:55'),('LST8C08C5F6','PLY73F9BC30','free_agent',NULL,700326.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST8C39B3AD','PLY0C1268C0','free_agent',NULL,1122143.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:11:59'),('LST95F2AEE9','PLY1A7F13ED','free_agent',NULL,633311.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LST99F14214','PLYBC52D96B','free_agent',NULL,642543.00,1,16,1,2025,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('LSTB41E5FCD','PLYB3FB1206','free_agent',NULL,1541696.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:09:39'),('LSTD71F4F9D','PLY58ED66D9','free_agent',NULL,1900568.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:07:22'),('LSTE70811F9','PLY7AB2930E','free_agent',NULL,1307516.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:07:32'),('LSTF3AC302D','PLYA16B6A9D','free_agent',NULL,956155.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:12:23'),('LSTFB3902B3','PLY4E360333','free_agent',NULL,1882509.00,0,16,1,2025,'2025-12-14 14:14:56','2025-12-14 17:07:13');
/*!40000 ALTER TABLE `market_listing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `match`
--

DROP TABLE IF EXISTS `match`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match` (
  `match_ID` varchar(20) NOT NULL,
  `season_ID` varchar(20) NOT NULL,
  `league_ID` varchar(20) NOT NULL,
  `home_team_ID` varchar(20) NOT NULL,
  `away_team_ID` varchar(20) NOT NULL,
  `referee_ID` varchar(20) DEFAULT NULL,
  `match_day` int NOT NULL,
  `match_month` int NOT NULL,
  `match_year` int NOT NULL,
  `match_week` int NOT NULL,
  `home_score` int DEFAULT '0',
  `away_score` int DEFAULT '0',
  `status` enum('scheduled','lineup_pending','lineup_submitted','in_progress','completed') DEFAULT 'scheduled',
  `home_lineup_submitted` tinyint(1) DEFAULT '0',
  `away_lineup_submitted` tinyint(1) DEFAULT '0',
  `is_reported` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`match_ID`),
  KEY `season_ID` (`season_ID`),
  KEY `league_ID` (`league_ID`),
  KEY `home_team_ID` (`home_team_ID`),
  KEY `away_team_ID` (`away_team_ID`),
  KEY `referee_ID` (`referee_ID`),
  CONSTRAINT `match_ibfk_1` FOREIGN KEY (`season_ID`) REFERENCES `season` (`season_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_ibfk_2` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_ibfk_3` FOREIGN KEY (`home_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_ibfk_4` FOREIGN KEY (`away_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_ibfk_5` FOREIGN KEY (`referee_ID`) REFERENCES `referee` (`referee_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `match`
--

LOCK TABLES `match` WRITE;
/*!40000 ALTER TABLE `match` DISABLE KEYS */;
INSERT INTO `match` VALUES ('MAT01ACA3BA','SEA_LIG002_1','LIG002','TEAM007','TEAM008','REF003',17,1,2025,1,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:38:47'),('MAT0802EE84','SEA_LIG1C8FEA_2','LIG1C8FEA','TEAMEFF63C','TEAMFCBE04',NULL,22,1,2025,1,0,0,'scheduled',0,0,0,'2025-12-14 17:13:13','2025-12-14 17:13:13'),('MAT2B981B70','SEA_LIG002_1','LIG002','TEAM006','TEAM005',NULL,7,2,2025,4,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT3D9385BB','SEA_LIG002_1','LIG002','TEAM005','TEAM008',NULL,27,1,2025,3,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT4B0C1EF0','SEA_LIG002_1','LIG002','TEAM008','TEAM005',NULL,20,2,2025,6,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT72C56C37','SEA_LIG002_1','LIG002','TEAM008','TEAM006',NULL,10,2,2025,5,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT7C2BC179','SEA_LIG002_1','LIG002','TEAM008','TEAM007',NULL,2,2,2025,4,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT85D6E98C','SEA_LIG002_1','LIG002','TEAM006','TEAM007',NULL,25,1,2025,3,0,0,'scheduled',1,0,0,'2025-12-14 08:28:06','2025-12-14 17:01:26'),('MAT8DAE8655','SEA_LIG002_1','LIG002','TEAM007','TEAM005',NULL,11,2,2025,5,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MAT9B29E8DA','SEA_LIG002_1','LIG002','TEAM005','TEAM007',NULL,22,1,2025,2,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MATCB7456F3','SEA_LIG002_1','LIG002','TEAM006','TEAM008',NULL,18,1,2025,2,0,0,'scheduled',1,0,0,'2025-12-14 08:28:06','2025-12-14 12:28:17'),('MATCCAE18E3','SEA_LIG002_1','LIG002','TEAM005','TEAM006','REF004',11,1,2025,1,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:38:44'),('MATCD8A90FB','SEA_LIG002_1','LIG002','TEAM007','TEAM006',NULL,15,2,2025,6,0,0,'scheduled',0,0,0,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('MATDC6E0C75','SEA_LIG1C8FEA_2','LIG1C8FEA','TEAMFCBE04','TEAMEFF63C',NULL,27,1,2025,2,0,0,'scheduled',0,0,0,'2025-12-14 17:13:13','2025-12-14 17:13:13');
/*!40000 ALTER TABLE `match` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `match_event`
--

DROP TABLE IF EXISTS `match_event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match_event` (
  `event_ID` varchar(20) NOT NULL,
  `match_ID` varchar(20) NOT NULL,
  `event_type` enum('goal','assist','yellow_card','red_card','substitution_in','substitution_out','injury','corner','throw_in') NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `related_player_ID` varchar(20) DEFAULT NULL,
  `event_minute` int NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_ID`),
  KEY `match_ID` (`match_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `team_ID` (`team_ID`),
  KEY `related_player_ID` (`related_player_ID`),
  CONSTRAINT `match_event_ibfk_1` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_event_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_event_ibfk_3` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_event_ibfk_4` FOREIGN KEY (`related_player_ID`) REFERENCES `player` (`player_ID`) ON DELETE SET NULL,
  CONSTRAINT `match_event_chk_1` CHECK (((`event_minute` >= 1) and (`event_minute` <= 90)))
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
-- Table structure for table `match_lineup`
--

DROP TABLE IF EXISTS `match_lineup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `match_lineup` (
  `lineup_ID` varchar(20) NOT NULL,
  `match_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `is_starter` tinyint(1) DEFAULT '1',
  `position_order` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`lineup_ID`),
  UNIQUE KEY `unique_match_player` (`match_ID`,`player_ID`),
  KEY `team_ID` (`team_ID`),
  KEY `player_ID` (`player_ID`),
  CONSTRAINT `match_lineup_ibfk_1` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_lineup_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `match_lineup_ibfk_3` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `match_lineup`
--

LOCK TABLES `match_lineup` WRITE;
/*!40000 ALTER TABLE `match_lineup` DISABLE KEYS */;
INSERT INTO `match_lineup` VALUES ('LIN0AD1D2DA','MATCB7456F3','TEAM006','PLY034',1,2,'2025-12-14 12:28:17'),('LIN13513BDA','MAT85D6E98C','TEAM006','PLY033',1,4,'2025-12-14 17:01:26'),('LIN2FE7D9CB','MAT85D6E98C','TEAM006','PLY034',1,2,'2025-12-14 17:01:26'),('LIN3DA27D98','MATCB7456F3','TEAM006','PLY035',1,4,'2025-12-14 12:28:17'),('LIN58E15222','MATCB7456F3','TEAM006','PLY032',1,3,'2025-12-14 12:28:17'),('LIN732DB8E7','MAT85D6E98C','TEAM006','PLY032',1,5,'2025-12-14 17:01:26'),('LIN78430402','MATCB7456F3','TEAM006','PLY031',1,1,'2025-12-14 12:28:17'),('LINC6DC18B6','MAT85D6E98C','TEAM006','PLY031',1,1,'2025-12-14 17:01:26'),('LIND324C81F','MATCB7456F3','TEAM006','PLY033',1,5,'2025-12-14 12:28:17'),('LINEA8FDE5C','MAT85D6E98C','TEAM006','PLY036',1,3,'2025-12-14 17:01:26');
/*!40000 ALTER TABLE `match_lineup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `match_view`
--

DROP TABLE IF EXISTS `match_view`;
/*!50001 DROP VIEW IF EXISTS `match_view`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `match_view` AS SELECT 
 1 AS `match_ID`,
 1 AS `season_ID`,
 1 AS `league_ID`,
 1 AS `home_team_ID`,
 1 AS `away_team_ID`,
 1 AS `referee_ID`,
 1 AS `match_day`,
 1 AS `match_month`,
 1 AS `match_year`,
 1 AS `match_week`,
 1 AS `home_score`,
 1 AS `away_score`,
 1 AS `status`,
 1 AS `home_lineup_submitted`,
 1 AS `away_lineup_submitted`,
 1 AS `is_reported`,
 1 AS `created_at`,
 1 AS `updated_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `medical_approval_request`
--

DROP TABLE IF EXISTS `medical_approval_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_approval_request` (
  `request_ID` varchar(20) NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `match_ID` varchar(20) NOT NULL,
  `coach_ID` varchar(20) NOT NULL,
  `status` enum('pending','approved','rejected','expired') DEFAULT 'pending',
  `responded_by` varchar(20) DEFAULT NULL,
  `response_notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `match_ID` (`match_ID`),
  KEY `coach_ID` (`coach_ID`),
  KEY `responded_by` (`responded_by`),
  CONSTRAINT `medical_approval_request_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_request_ibfk_2` FOREIGN KEY (`match_ID`) REFERENCES `match` (`match_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_request_ibfk_3` FOREIGN KEY (`coach_ID`) REFERENCES `coach` (`coach_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_approval_request_ibfk_4` FOREIGN KEY (`responded_by`) REFERENCES `medical_staff` (`medical_staff_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_approval_request`
--

LOCK TABLES `medical_approval_request` WRITE;
/*!40000 ALTER TABLE `medical_approval_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `medical_approval_request` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medical_staff`
--

DROP TABLE IF EXISTS `medical_staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_staff` (
  `medical_staff_ID` varchar(20) NOT NULL,
  `user_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `specialization` varchar(100) DEFAULT NULL,
  `years_of_experience` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`medical_staff_ID`),
  UNIQUE KEY `user_ID` (`user_ID`),
  UNIQUE KEY `team_ID` (`team_ID`),
  CONSTRAINT `medical_staff_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `medical_staff_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medical_staff`
--

LOCK TABLES `medical_staff` WRITE;
/*!40000 ALTER TABLE `medical_staff` DISABLE KEYS */;
INSERT INTO `medical_staff` VALUES ('MED001','USR_MED001','TEAM001','Sports Medicine',15,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED002','USR_MED002','TEAM002','Sports Medicine',12,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED003','USR_MED003','TEAM003','Orthopedics',18,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED004','USR_MED004','TEAM004','Sports Medicine',14,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED005','USR_MED005','TEAM005','Physiotherapy',20,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED006','USR_MED006','TEAM006','Sports Medicine',16,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED007','USR_MED007','TEAM007','Orthopedics',10,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED008','USR_MED008','TEAM008','Sports Medicine',11,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('MED2D661FFF','USR_B5E0DD06','TEAMEFF63C','Sports Medicine',0,'2025-12-14 14:10:57','2025-12-14 14:10:57'),('MED77828C8D','USR_66867544','TEAMFCBE04','Physiotherapist',0,'2025-12-14 14:11:46','2025-12-14 14:11:46'),('MED880582E1','USR_9A183C95','TEAMFEC41D','Physiotherapist',0,'2025-12-14 14:11:24','2025-12-14 14:11:24');
/*!40000 ALTER TABLE `medical_staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player`
--

DROP TABLE IF EXISTS `player`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player` (
  `player_ID` varchar(20) NOT NULL,
  `user_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) DEFAULT NULL,
  `position` varchar(50) DEFAULT NULL,
  `jersey_number` int DEFAULT NULL,
  `nationality` varchar(100) DEFAULT NULL,
  `age` int DEFAULT NULL,
  `market_value` decimal(15,2) NOT NULL DEFAULT '1000000.00',
  `is_injured` tinyint(1) DEFAULT '0',
  `injury_description` varchar(255) DEFAULT NULL,
  `injury_recovery_day` int DEFAULT NULL,
  `injury_recovery_month` int DEFAULT NULL,
  `injury_recovery_year` int DEFAULT NULL,
  `is_suspended` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`player_ID`),
  UNIQUE KEY `user_ID` (`user_ID`),
  KEY `team_ID` (`team_ID`),
  CONSTRAINT `player_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player`
--

LOCK TABLES `player` WRITE;
/*!40000 ALTER TABLE `player` DISABLE KEYS */;
INSERT INTO `player` VALUES ('PLY001','USR_PLY001','TEAM001','Forward',10,'England',26,80000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY002','USR_PLY002','TEAM001','Midfielder',8,'Portugal',29,70000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY003','USR_PLY003','TEAM001','Midfielder',18,'Brazil',31,30000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY004','USR_PLY004','TEAM001','Defender',6,'Argentina',25,50000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY005','USR_PLY005','TEAM001','Goalkeeper',24,'Cameroon',27,40000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY006','USR_PLY006','TEAM001','Forward',17,'Argentina',19,50000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY007','USR_PLY007','TEAM002','Forward',11,'Egypt',31,90000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY008','USR_PLY008','TEAM002','Forward',9,'Uruguay',24,70000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY009','USR_PLY009','TEAM002','Midfielder',10,'Argentina',24,60000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY010','USR_PLY010','TEAM002','Defender',4,'Netherlands',32,50000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY011','USR_PLY011','TEAM002','Goalkeeper',1,'Brazil',31,40000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY012','USR_PLY012','TEAM002','Midfielder',8,'Hungary',23,60000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY013','USR_PLY013','TEAM003','Midfielder',20,'England',21,80000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY014','USR_PLY014','TEAM003','Forward',15,'Senegal',22,50000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY015','USR_PLY015','TEAM003','Midfielder',25,'Ecuador',22,75000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY016','USR_PLY016','TEAM003','Defender',6,'Brazil',39,15000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY017','USR_PLY017','TEAM003','Goalkeeper',1,'Spain',26,30000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY018','USR_PLY018','TEAM003','Forward',10,'Ukraine',23,40000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY019','USR_PLY019','TEAM004','Forward',7,'England',22,120000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY020','USR_PLY020','TEAM004','Midfielder',8,'Norway',25,100000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY021','USR_PLY021','TEAM004','Midfielder',41,'England',25,100000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY022','USR_PLY022','TEAM004','Defender',2,'France',22,90000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY023','USR_PLY023','TEAM004','Goalkeeper',22,'Spain',28,35000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY024','USR_PLY024','TEAM004','Forward',29,'Germany',24,65000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY025','USR_PLY025','TEAM005','Forward',7,'Brazil',23,150000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY026','USR_PLY026','TEAM005','Midfielder',5,'England',20,180000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY027','USR_PLY027','TEAM005','Midfielder',15,'Uruguay',25,100000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY028','USR_PLY028','TEAM005','Defender',22,'Germany',30,40000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY029','USR_PLY029','TEAM005','Goalkeeper',1,'Belgium',31,50000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY030','USR_PLY030','TEAM005','Forward',11,'Brazil',23,100000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY031','USR_PLY031','TEAM006','Midfielder',8,'Spain',21,100000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY032','USR_PLY032','TEAM006','Midfielder',6,'Spain',19,90000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY033','USR_PLY033','TEAM006','Defender',4,'Uruguay',24,80000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY034','USR_PLY034','TEAM006','Goalkeeper',1,'Germany',31,35000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY035','USR_PLY035','TEAM006','Forward',11,'Brazil',27,70000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY036','USR_PLY036','TEAM006','Forward',19,'Spain',16,90000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY037','USR_PLY037','TEAM007','Forward',7,'France',32,30000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY038','USR_PLY038','TEAM007','Forward',9,'Spain',31,20000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY039','USR_PLY039','TEAM007','Midfielder',6,'Spain',31,25000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY040','USR_PLY040','TEAM007','Defender',2,'Uruguay',28,35000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY041','USR_PLY041','TEAM007','Goalkeeper',13,'Slovenia',31,30000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY042','USR_PLY042','TEAM007','Midfielder',14,'Spain',28,40000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY043','USR_PLY043','TEAM008','Forward',5,'Argentina',29,15000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY044','USR_PLY044','TEAM008','Midfielder',10,'Croatia',35,5000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY045','USR_PLY045','TEAM008','Defender',3,'Brazil',30,25000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY046','USR_PLY046','TEAM008','Goalkeeper',13,'Morocco',32,15000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY047','USR_PLY047','TEAM008','Forward',11,'Argentina',31,10000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY048','USR_PLY048','TEAM008','Defender',16,'Spain',38,3000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('PLY049','USR_PLY049','TEAM001','Forward',NULL,'England',25,5000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 17:06:44'),('PLY050','USR_PLY050','TEAMEFF63C','Midfielder',NULL,'Spain',27,8000000.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 08:26:05','2025-12-14 17:11:39'),('PLY0C1268C0','USR_65BB3D83','TEAMEFF63C','LW',NULL,'Netherlands',35,1122143.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:11:59'),('PLY11EC27F2','USR_2099AD76',NULL,'LB',NULL,'Spain',23,642119.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLY1A7F13ED','USR_B9D2E935',NULL,'LB',NULL,'Germany',25,633311.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLY453707B7','USR_EC5ACB7D','TEAMEFF63C','ST',NULL,'Germany',35,1015593.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:12:13'),('PLY48DF73FB','USR_18A76B89','TEAMFCBE04','CAM',NULL,'Belgium',27,1714179.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:06:55'),('PLY4E360333','USR_229427EA','TEAMFCBE04','LW',NULL,'England',28,1882509.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:07:13'),('PLY58ED66D9','USR_BC007193','TEAMFCBE04','ST',NULL,'France',23,1900568.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:07:22'),('PLY5FAB0866','USR_B623E707','TEAMEFF63C','GK',NULL,'Netherlands',29,713804.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:12:49'),('PLY684B13E6','USR_CE99975C',NULL,'LB',NULL,'Germany',30,507147.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLY73F9BC30','USR_D6775B0C',NULL,'GK',NULL,'Italy',32,700326.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLY785B0D7A','USR_D409FCDC',NULL,'CB',NULL,'Italy',25,606405.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLY7AB2930E','USR_099FC471','TEAMFCBE04','LW',NULL,'Spain',24,1307516.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:07:32'),('PLY7ED1CBF5','USR_D5C0C835','TEAMFCBE04','CAM',NULL,'Germany',19,2261164.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:07:43'),('PLY92DD1B99','USR_9A9FCD71','TEAMEFF63C','CAM',NULL,'Netherlands',35,1163019.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:11:48'),('PLY9FAA10C5','USR_5F8BED00',NULL,'LB',NULL,'Germany',18,526736.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLYA16B6A9D','USR_97997976','TEAMEFF63C','CDM',NULL,'France',29,956155.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:12:23'),('PLYB3FB1206','USR_CF5BBF17','TEAMFCBE04','ST',NULL,'Argentina',21,1541696.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 17:09:39'),('PLYBC52D96B','USR_418F25AA',NULL,'CB',NULL,'Italy',27,642543.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLYE97BB69D','USR_C2A63A18',NULL,'LB',NULL,'England',22,557755.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56'),('PLYF167068A','USR_702CE1EE',NULL,'RB',NULL,'Italy',25,608068.00,0,NULL,NULL,NULL,NULL,0,'2025-12-14 14:14:56','2025-12-14 14:14:56');
/*!40000 ALTER TABLE `player` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `player_contract`
--

DROP TABLE IF EXISTS `player_contract`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `player_contract` (
  `contract_ID` varchar(20) NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `start_day` int NOT NULL,
  `start_month` int NOT NULL,
  `start_year` int NOT NULL,
  `end_day` int NOT NULL,
  `end_month` int NOT NULL,
  `end_year` int NOT NULL,
  `wage` decimal(15,2) DEFAULT '0.00',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`contract_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `team_ID` (`team_ID`),
  CONSTRAINT `player_contract_ibfk_1` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE,
  CONSTRAINT `player_contract_ibfk_2` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `player_contract`
--

LOCK TABLES `player_contract` WRITE;
/*!40000 ALTER TABLE `player_contract` DISABLE KEYS */;
INSERT INTO `player_contract` VALUES ('CON001','PLY001','TEAM001',1,7,2024,30,6,2028,250000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON002','PLY002','TEAM001',1,7,2023,30,6,2027,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON003','PLY003','TEAM001',1,7,2022,30,6,2026,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON004','PLY004','TEAM001',1,7,2022,30,6,2027,120000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON005','PLY005','TEAM001',1,7,2023,30,6,2028,100000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON006','PLY006','TEAM001',1,7,2023,30,6,2028,80000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON007','PLY007','TEAM002',1,7,2023,30,6,2026,350000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON008','PLY008','TEAM002',1,7,2022,30,6,2028,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON009','PLY009','TEAM002',1,7,2023,30,6,2028,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON010','PLY010','TEAM002',1,7,2022,30,6,2025,220000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON011','PLY011','TEAM002',1,7,2022,30,6,2027,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON012','PLY012','TEAM002',1,7,2023,30,6,2028,120000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON013','PLY013','TEAM003',1,7,2023,30,6,2030,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON014','PLY014','TEAM003',1,7,2023,30,6,2029,100000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON015','PLY015','TEAM003',1,7,2023,30,6,2031,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON016','PLY016','TEAM003',1,7,2022,30,6,2025,120000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON017','PLY017','TEAM003',1,7,2023,30,6,2030,100000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON018','PLY018','TEAM003',1,7,2023,30,6,2030,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON019','PLY019','TEAM004',1,7,2023,30,6,2027,300000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON020','PLY020','TEAM004',1,7,2023,30,6,2028,250000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON021','PLY021','TEAM004',1,7,2023,30,6,2028,250000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON022','PLY022','TEAM004',1,7,2023,30,6,2027,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON023','PLY023','TEAM004',1,7,2023,30,6,2027,100000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON024','PLY024','TEAM004',1,7,2023,30,6,2028,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON025','PLY025','TEAM005',1,7,2023,30,6,2027,400000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON026','PLY026','TEAM005',1,7,2023,30,6,2029,350000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON027','PLY027','TEAM005',1,7,2022,30,6,2027,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON028','PLY028','TEAM005',1,7,2022,30,6,2026,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON029','PLY029','TEAM005',1,7,2022,30,6,2026,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON030','PLY030','TEAM005',1,7,2023,30,6,2028,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON031','PLY031','TEAM006',1,7,2022,30,6,2026,200000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON032','PLY032','TEAM006',1,7,2022,30,6,2026,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON033','PLY033','TEAM006',1,7,2022,30,6,2026,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON034','PLY034','TEAM006',1,7,2022,30,6,2025,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON035','PLY035','TEAM006',1,7,2022,30,6,2027,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON036','PLY036','TEAM006',1,7,2023,30,6,2030,100000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON037','PLY037','TEAM007',1,7,2023,30,6,2026,250000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON038','PLY038','TEAM007',1,7,2022,30,6,2025,150000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON039','PLY039','TEAM007',1,7,2022,30,6,2025,140000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON040','PLY040','TEAM007',1,7,2022,30,6,2026,120000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON041','PLY041','TEAM007',1,7,2022,30,6,2028,180000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON042','PLY042','TEAM007',1,7,2022,30,6,2027,120000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON043','PLY043','TEAM008',1,7,2022,30,6,2025,80000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON044','PLY044','TEAM008',1,7,2022,30,6,2025,60000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON045','PLY045','TEAM008',1,7,2022,30,6,2026,90000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON046','PLY046','TEAM008',1,7,2022,30,6,2026,80000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON047','PLY047','TEAM008',1,7,2022,30,6,2025,70000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON048','PLY048','TEAM008',1,7,2022,30,6,2025,40000.00,1,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('CON155BD3BF','PLY050','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:11:39','2025-12-14 17:11:39'),('CON253E4E39','PLY0C1268C0','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:11:59','2025-12-14 17:11:59'),('CON27150AED','PLY453707B7','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:12:13','2025-12-14 17:12:13'),('CON58475FA9','PLY7AB2930E','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:07:32','2025-12-14 17:07:32'),('CON87EEE7CA','PLY5FAB0866','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:12:49','2025-12-14 17:12:49'),('CON90EFF86F','PLYA16B6A9D','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:12:23','2025-12-14 17:12:23'),('CON9D0C01E4','PLY4E360333','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:07:13','2025-12-14 17:07:13'),('CONB6821045','PLY92DD1B99','TEAMEFF63C',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:11:48','2025-12-14 17:11:48'),('CONB9AD761A','PLY7ED1CBF5','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:07:43','2025-12-14 17:07:43'),('CONC792DB51','PLY049','TEAM001',16,1,2025,15,6,2027,100000.00,1,'2025-12-14 17:06:44','2025-12-14 17:06:44'),('CONED107FA7','PLY48DF73FB','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:06:55','2025-12-14 17:06:55'),('CONEE003504','PLY58ED66D9','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:07:22','2025-12-14 17:07:22'),('CONEECA52F2','PLYB3FB1206','TEAMFCBE04',16,1,2025,14,12,2027,50000.00,1,'2025-12-14 17:09:39','2025-12-14 17:09:39');
/*!40000 ALTER TABLE `player_contract` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `player_season_stats`
--

DROP TABLE IF EXISTS `player_season_stats`;
/*!50001 DROP VIEW IF EXISTS `player_season_stats`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `player_season_stats` AS SELECT 
 1 AS `player_ID`,
 1 AS `user_ID`,
 1 AS `player_name`,
 1 AS `team_ID`,
 1 AS `team_name`,
 1 AS `season_ID`,
 1 AS `league_ID`,
 1 AS `matches_played`,
 1 AS `goals`,
 1 AS `assists`,
 1 AS `yellow_cards`,
 1 AS `red_cards`,
 1 AS `corners`,
 1 AS `throw_ins`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `referee`
--

DROP TABLE IF EXISTS `referee`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `referee` (
  `referee_ID` varchar(20) NOT NULL,
  `user_ID` varchar(20) NOT NULL,
  `league_ID` varchar(20) NOT NULL,
  `licence_no` varchar(50) DEFAULT NULL,
  `years_of_experience` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`referee_ID`),
  UNIQUE KEY `user_ID` (`user_ID`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `referee_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `user` (`user_ID`) ON DELETE CASCADE,
  CONSTRAINT `referee_ibfk_2` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `referee`
--

LOCK TABLES `referee` WRITE;
/*!40000 ALTER TABLE `referee` DISABLE KEYS */;
INSERT INTO `referee` VALUES ('REF001','USR_REF001','LIG001','ENG-001',15,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('REF002','USR_REF002','LIG001','ENG-002',12,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('REF003','USR_REF003','LIG002','ESP-001',18,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('REF004','USR_REF004','LIG002','ESP-002',14,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('REF4521CEB9','USR_F863C7DC','LIG1C8FEA','LIC9EF1B8',2,'2025-12-14 14:09:26','2025-12-14 14:09:26');
/*!40000 ALTER TABLE `referee` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `season`
--

DROP TABLE IF EXISTS `season`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `season` (
  `season_ID` varchar(20) NOT NULL,
  `league_ID` varchar(20) NOT NULL,
  `season_number` int NOT NULL DEFAULT '1',
  `is_started` tinyint(1) DEFAULT '0',
  `is_finished` tinyint(1) DEFAULT '0',
  `start_day` int DEFAULT NULL,
  `start_month` int DEFAULT NULL,
  `start_year` int DEFAULT NULL,
  `end_day` int DEFAULT NULL,
  `end_month` int DEFAULT NULL,
  `end_year` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`season_ID`),
  UNIQUE KEY `unique_league_season` (`league_ID`,`season_number`),
  CONSTRAINT `season_ibfk_1` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `season`
--

LOCK TABLES `season` WRITE;
/*!40000 ALTER TABLE `season` DISABLE KEYS */;
INSERT INTO `season` VALUES ('SEA_LIG002_1','LIG002',1,1,0,11,1,2025,21,2,2025,'2025-12-14 08:28:06','2025-12-14 08:28:06'),('SEA_LIG1C8FEA_1','LIG1C8FEA',1,0,0,NULL,NULL,NULL,NULL,NULL,NULL,'2025-12-14 13:46:03','2025-12-14 13:46:03'),('SEA_LIG1C8FEA_2','LIG1C8FEA',2,1,0,16,1,2025,29,1,2025,'2025-12-14 17:13:13','2025-12-14 17:13:13');
/*!40000 ALTER TABLE `season` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `team`
--

DROP TABLE IF EXISTS `team`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `team` (
  `team_ID` varchar(20) NOT NULL,
  `league_ID` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `budget` decimal(15,2) NOT NULL DEFAULT '10000000.00',
  `stadium_name` varchar(100) DEFAULT NULL,
  `stadium_city` varchar(100) DEFAULT NULL,
  `stadium_capacity` int DEFAULT '50000',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`team_ID`),
  KEY `league_ID` (`league_ID`),
  CONSTRAINT `team_ibfk_1` FOREIGN KEY (`league_ID`) REFERENCES `league` (`league_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `team`
--

LOCK TABLES `team` WRITE;
/*!40000 ALTER TABLE `team` DISABLE KEYS */;
INSERT INTO `team` VALUES ('TEAM001','LIG001','Manchester United',145000000.00,'Old Trafford','Manchester',74879,'2025-12-14 08:26:05','2025-12-14 17:06:44'),('TEAM002','LIG001','Liverpool',140000000.00,'Anfield','Liverpool',61276,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM003','LIG001','Chelsea',130000000.00,'Stamford Bridge','London',40853,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM004','LIG001','Arsenal',120000000.00,'Emirates Stadium','London',60704,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM005','LIG002','Real Madrid',200000000.00,'Santiago Bernabeu','Madrid',81044,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM006','LIG002','Barcelona',180000000.00,'Camp Nou','Barcelona',99354,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM007','LIG002','Atletico Madrid',100000000.00,'Wanda Metropolitano','Madrid',68456,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM008','LIG002','Sevilla',80000000.00,'Ramon Sanchez Pizjuan','Sevilla',43883,'2025-12-14 08:26:05','2025-12-14 08:26:05'),('TEAM21FCB0','LIG001','SalamSucuk',10000000.00,'SalihAbi','Mamak',50000,'2025-12-14 13:48:31','2025-12-14 13:48:31'),('TEAMEFF63C','LIG1C8FEA','CS353',9998150.00,'Eryaman','Göksu',50000,'2025-12-14 13:46:58','2025-12-14 17:12:49'),('TEAMFCBE04','LIG1C8FEA','AgalarUnited',933964.00,'BilkentHalisaha','Ankara',50000,'2025-12-14 13:46:13','2025-12-14 17:09:39'),('TEAMFEC41D','LIG001','AgalarUnited',10000000.00,'BilkentHalisaha','Ankara',50000,'2025-12-14 08:36:02','2025-12-14 08:36:02');
/*!40000 ALTER TABLE `team` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `training`
--

DROP TABLE IF EXISTS `training`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `training` (
  `training_ID` varchar(20) NOT NULL,
  `team_ID` varchar(20) NOT NULL,
  `coach_ID` varchar(20) NOT NULL,
  `training_day` int NOT NULL,
  `training_month` int NOT NULL,
  `training_year` int NOT NULL,
  `training_time` varchar(10) DEFAULT '10:00',
  `training_type` varchar(100) DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `duration_minutes` int DEFAULT '90',
  `status` enum('scheduled','completed','cancelled') DEFAULT 'scheduled',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`training_ID`),
  KEY `team_ID` (`team_ID`),
  KEY `coach_ID` (`coach_ID`),
  CONSTRAINT `training_ibfk_1` FOREIGN KEY (`team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE,
  CONSTRAINT `training_ibfk_2` FOREIGN KEY (`coach_ID`) REFERENCES `coach` (`coach_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `training`
--

LOCK TABLES `training` WRITE;
/*!40000 ALTER TABLE `training` DISABLE KEYS */;
INSERT INTO `training` VALUES ('TRN930311F4','TEAM001','COA001',20,1,2025,'15:30','Tactical','Updated: Formation and set pieces',120,'scheduled','2025-12-14 13:48:57','2025-12-14 13:51:38'),('TRNF5F59415','TEAM006','COA006',15,12,2025,'10:00','Physical','Gelin LAA',90,'scheduled','2025-12-14 14:29:14','2025-12-14 14:29:14');
/*!40000 ALTER TABLE `training` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `training_participation`
--

DROP TABLE IF EXISTS `training_participation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `training_participation` (
  `participation_ID` varchar(20) NOT NULL,
  `training_ID` varchar(20) NOT NULL,
  `player_ID` varchar(20) NOT NULL,
  `status` enum('invited','accepted','declined','no_response') DEFAULT 'invited',
  `attended` tinyint(1) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`participation_ID`),
  UNIQUE KEY `unique_training_player` (`training_ID`,`player_ID`),
  KEY `player_ID` (`player_ID`),
  CONSTRAINT `training_participation_ibfk_1` FOREIGN KEY (`training_ID`) REFERENCES `training` (`training_ID`) ON DELETE CASCADE,
  CONSTRAINT `training_participation_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `training_participation`
--

LOCK TABLES `training_participation` WRITE;
/*!40000 ALTER TABLE `training_participation` DISABLE KEYS */;
INSERT INTO `training_participation` VALUES ('TRP042C781F','TRNF5F59415','PLY035','invited',NULL,'2025-12-14 14:29:17','2025-12-14 14:29:17'),('TRP08001969','TRN930311F4','PLY001','accepted',NULL,'2025-12-14 13:48:57','2025-12-14 16:42:31'),('TRP09AE43E5','TRN930311F4','PLY003','invited',NULL,'2025-12-14 13:48:57','2025-12-14 13:48:57'),('TRP2CBACB2F','TRN930311F4','PLY004','invited',NULL,'2025-12-14 13:51:46','2025-12-14 13:51:46'),('TRP57A0BEBA','TRN930311F4','PLY002','invited',NULL,'2025-12-14 13:48:57','2025-12-14 13:48:57'),('TRP62CB1787','TRN930311F4','PLY005','invited',NULL,'2025-12-14 13:51:46','2025-12-14 13:51:46'),('TRP86628D58','TRNF5F59415','PLY031','invited',NULL,'2025-12-14 14:29:17','2025-12-14 14:29:17'),('TRPB7E4774E','TRNF5F59415','PLY036','accepted',NULL,'2025-12-14 14:29:17','2025-12-14 16:30:15'),('TRPB9251495','TRNF5F59415','PLY032','invited',NULL,'2025-12-14 14:29:17','2025-12-14 14:29:17'),('TRPBDB0B4EA','TRNF5F59415','PLY034','invited',NULL,'2025-12-14 14:29:17','2025-12-14 14:29:17'),('TRPD2D352E6','TRNF5F59415','PLY033','invited',NULL,'2025-12-14 14:29:17','2025-12-14 14:29:17');
/*!40000 ALTER TABLE `training_participation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transfer_offer`
--

DROP TABLE IF EXISTS `transfer_offer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transfer_offer` (
  `offer_ID` varchar(20) NOT NULL,
  `listing_ID` varchar(20) DEFAULT NULL,
  `player_ID` varchar(20) NOT NULL,
  `offering_team_ID` varchar(20) NOT NULL,
  `offered_price` decimal(15,2) NOT NULL,
  `offered_wage` decimal(15,2) DEFAULT '0.00',
  `contract_end_day` int NOT NULL,
  `contract_end_month` int NOT NULL,
  `contract_end_year` int NOT NULL,
  `status` enum('pending','accepted','rejected','cancelled') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`offer_ID`),
  KEY `listing_ID` (`listing_ID`),
  KEY `player_ID` (`player_ID`),
  KEY `offering_team_ID` (`offering_team_ID`),
  CONSTRAINT `transfer_offer_ibfk_1` FOREIGN KEY (`listing_ID`) REFERENCES `market_listing` (`listing_ID`) ON DELETE SET NULL,
  CONSTRAINT `transfer_offer_ibfk_2` FOREIGN KEY (`player_ID`) REFERENCES `player` (`player_ID`) ON DELETE CASCADE,
  CONSTRAINT `transfer_offer_ibfk_3` FOREIGN KEY (`offering_team_ID`) REFERENCES `team` (`team_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transfer_offer`
--

LOCK TABLES `transfer_offer` WRITE;
/*!40000 ALTER TABLE `transfer_offer` DISABLE KEYS */;
INSERT INTO `transfer_offer` VALUES ('OFR19FC93DE','LST0AA979BB','PLY5FAB0866','TEAMEFF63C',600.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:50','2025-12-14 17:12:49'),('OFR202184A3','LST7530867B','PLY48DF73FB','TEAMFCBE04',1714179.00,50000.00,14,12,2027,'accepted','2025-12-14 17:04:12','2025-12-14 17:06:55'),('OFR2DCAC431','LST001','PLY049','TEAM001',5000000.00,100000.00,15,6,2027,'accepted','2025-12-14 16:41:28','2025-12-14 17:06:44'),('OFR4CED23CF','LSTFB3902B3','PLY4E360333','TEAMFCBE04',1882509.00,50000.00,14,12,2027,'accepted','2025-12-14 17:04:11','2025-12-14 17:07:13'),('OFR5B598B31','LSTF3AC302D','PLYA16B6A9D','TEAMEFF63C',500.00,50000.00,14,12,2027,'rejected','2025-12-14 17:10:40','2025-12-14 17:12:23'),('OFR61BE5866','LSTD71F4F9D','PLY58ED66D9','TEAMFCBE04',1900568.00,50000.00,14,12,2027,'accepted','2025-12-14 17:04:09','2025-12-14 17:07:22'),('OFR61F50AC2','LST50B65ADA','PLY7ED1CBF5','TEAMFCBE04',2261164.00,50000.00,14,12,2027,'accepted','2025-12-14 17:04:01','2025-12-14 17:07:43'),('OFR6F98CD90','LSTB41E5FCD','PLYB3FB1206','TEAMFCBE04',100.00,50000.00,14,12,2027,'accepted','2025-12-14 17:09:20','2025-12-14 17:09:39'),('OFR77B9826E','LSTB41E5FCD','PLYB3FB1206','TEAMFCBE04',1541696.00,50000.00,14,12,2027,'rejected','2025-12-14 17:04:15','2025-12-14 17:07:51'),('OFR82E71FDE','LST6313A869','PLY453707B7','TEAMEFF63C',300.00,50000.00,14,12,2027,'rejected','2025-12-14 17:10:31','2025-12-14 17:12:12'),('OFR903E643A','LST6313A869','PLY453707B7','TEAMEFF63C',400.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:35','2025-12-14 17:12:13'),('OFR946AB4F0','LST02810F84','PLY92DD1B99','TEAMEFF63C',100.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:25','2025-12-14 17:11:48'),('OFRB8BBFD5E','LST0AA979BB','PLY5FAB0866','TEAMEFF63C',630.00,50000.00,14,12,2027,'rejected','2025-12-14 17:10:56','2025-12-14 17:12:49'),('OFRBDD044FB','LSTE70811F9','PLY7AB2930E','TEAMFCBE04',1307516.00,50000.00,14,12,2027,'accepted','2025-12-14 17:04:16','2025-12-14 17:07:32'),('OFRC467F887','LST8C39B3AD','PLY0C1268C0','TEAMEFF63C',200.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:28','2025-12-14 17:11:59'),('OFRDFFF5391','LSTF3AC302D','PLYA16B6A9D','TEAMEFF63C',550.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:45','2025-12-14 17:12:23'),('OFRE99F658C','LST002','PLY050','TEAMEFF63C',0.00,50000.00,14,12,2027,'accepted','2025-12-14 17:10:15','2025-12-14 17:11:39');
/*!40000 ALTER TABLE `transfer_offer` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `user_ID` varchar(20) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `user_name` varchar(100) NOT NULL,
  `role` enum('admin','player','coach','referee','medical_staff') NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_ID`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES ('USR_02ABD6FF','salam12@ex.com','123456','Alexis','coach','2025-12-14 15:40:59','2025-12-14 15:40:59'),('USR_099FC471','player_76a5c7f3@market.com','123456','Gabriel Wagner','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_18A76B89','player_1ea1ecfd@market.com','123456','Ivan Weber','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_2099AD76','player_4ebd1a49@market.com','123456','Xavier Rossi','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_229427EA','player_540bbf46@market.com','123456','James Romano','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_3448C8DE','salam2@ex.com','123456','Alexis','coach','2025-12-14 14:12:48','2025-12-14 14:12:48'),('USR_3DAEB631','fatih1@terim.com','123456','Fatih Terim','coach','2025-12-14 15:41:31','2025-12-14 15:41:31'),('USR_418F25AA','player_46c5eb40@market.com','123456','Thomas Russo','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_49887165','salam1@ex.com','123456','Alexis','coach','2025-12-14 14:10:15','2025-12-14 14:10:15'),('USR_5F8BED00','player_c9e1e621@market.com','123456','Hugo Russo','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_65BB3D83','player_54ec5fdb@market.com','123456','Ivan Rossi','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_66867544','thirteen@house.com','123456','Thirteen','medical_staff','2025-12-14 14:11:46','2025-12-14 14:11:46'),('USR_702CE1EE','player_123049d3@market.com','123456','Paul Wagner','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_97997976','player_d012fac5@market.com','123456','Kevin Meyer','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_9A183C95','james@house.com','123456','Dr James Wilson','medical_staff','2025-12-14 14:11:24','2025-12-14 14:11:24'),('USR_9A9FCD71','player_798fa984@market.com','123456','Nick Rodriguez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_ADM001','admin@league.com','123456','System Admin','admin','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_B5E0DD06','house@gmail.com','123456','Doctor House mD','medical_staff','2025-12-14 14:10:57','2025-12-14 14:10:57'),('USR_B623E707','player_caf5cb03@market.com','123456','Thomas Martinez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_B9D2E935','player_d55b3368@market.com','123456','Thomas Rossi','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_BC007193','player_e3954842@market.com','123456','Jan Wagner','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_C2A63A18','player_369e3122@market.com','123456','Fabio Russo','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_C6ADB002','fatih@terim.com','123456','Fatih Terim','coach','2025-12-14 14:25:23','2025-12-14 14:25:23'),('USR_CE99975C','player_12b3b544@market.com','123456','Bruno Romano','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_CF5BBF17','player_354edbfe@market.com','123456','Gabriel Muller','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_COA001','coach.manu@league.com','123456','Erik ten Hag','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA002','coach.liverpool@league.com','123456','Jurgen Klopp','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA003','coach.chelsea@league.com','123456','Mauricio Pochettino','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA004','coach.arsenal@league.com','123456','Mikel Arteta','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA005','coach.madrid@league.com','123456','Carlo Ancelotti','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA006','coach.barca@league.com','123456','Xavi Hernandez','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA007','coach.atleti@league.com','123456','Diego Simeone','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_COA008','coach.sevilla@league.com','123456','Jose Luis Mendilibar','coach','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_D409FCDC','player_4198adf5@market.com','123456','David Fernandez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_D5C0C835','player_fb245491@market.com','123456','Kevin Gonzalez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_D6775B0C','player_bd4faa9d@market.com','123456','Thomas Lopez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_EC5ACB7D','player_fccdeaf5@market.com','123456','Leo Perez','player','2025-12-14 14:14:56','2025-12-14 14:14:56'),('USR_F863C7DC','john@db.com','123456','John Smith','referee','2025-12-14 14:09:26','2025-12-14 14:09:26'),('USR_MED001','med.manu@league.com','123456','Dr. Steve McNally','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED002','med.liverpool@league.com','123456','Dr. Andrew Massey','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED003','med.chelsea@league.com','123456','Dr. Paco Biosca','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED004','med.arsenal@league.com','123456','Dr. Gary ODriscoll','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED005','med.madrid@league.com','123456','Dr. Jesus Olmo','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED006','med.barca@league.com','123456','Dr. Ricard Pruna','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED007','med.atleti@league.com','123456','Dr. Oscar Celada','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_MED008','med.sevilla@league.com','123456','Dr. Antonio Martinez','medical_staff','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY001','rashford@league.com','123456','Marcus Rashford','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY002','bruno@league.com','123456','Bruno Fernandes','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY003','casemiro@league.com','123456','Casemiro','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY004','martinez@league.com','123456','Lisandro Martinez','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY005','onana@league.com','123456','Andre Onana','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY006','garnacho@league.com','123456','Alejandro Garnacho','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY007','salah@league.com','123456','Mohamed Salah','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY008','nunez@league.com','123456','Darwin Nunez','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY009','macallister@league.com','123456','Alexis Mac Allister','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY010','vandijk@league.com','123456','Virgil van Dijk','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY011','alisson@league.com','123456','Alisson Becker','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY012','szoboszlai@league.com','123456','Dominik Szoboszlai','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY013','palmer@league.com','123456','Cole Palmer','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY014','jackson@league.com','123456','Nicolas Jackson','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY015','caicedo@league.com','123456','Moises Caicedo','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY016','silva@league.com','123456','Thiago Silva','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY017','sanchez@league.com','123456','Robert Sanchez','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY018','mudryk@league.com','123456','Mykhailo Mudryk','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY019','saka@league.com','123456','Bukayo Saka','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY020','odegaard@league.com','123456','Martin Odegaard','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY021','rice@league.com','123456','Declan Rice','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY022','saliba@league.com','123456','William Saliba','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY023','raya@league.com','123456','David Raya','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY024','havertz@league.com','123456','Kai Havertz','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY025','vinicius@league.com','123456','Vinicius Junior','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY026','bellingham@league.com','123456','Jude Bellingham','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY027','valverde@league.com','123456','Federico Valverde','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY028','rudiger@league.com','123456','Antonio Rudiger','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY029','courtois@league.com','123456','Thibaut Courtois','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY030','rodrygo@league.com','123456','Rodrygo','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY031','pedri@league.com','123456','Pedri','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY032','gavi@league.com','123456','Gavi','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY033','araujo@league.com','123456','Ronald Araujo','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY034','ter_stegen@league.com','123456','Marc-Andre ter Stegen','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY035','raphinha@league.com','123456','Raphinha','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY036','lamine@league.com','123456','Lamine Yamal','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY037','griezmann@league.com','123456','Antoine Griezmann','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY038','morata@league.com','123456','Alvaro Morata','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY039','koke@league.com','123456','Koke','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY040','gimenez@league.com','123456','Jose Gimenez','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY041','oblak@league.com','123456','Jan Oblak','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY042','llorente@league.com','123456','Marcos Llorente','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY043','ocampos@league.com','123456','Lucas Ocampos','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY044','rakitic@league.com','123456','Ivan Rakitic','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY045','diego_carlos@league.com','123456','Diego Carlos','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY046','bono@league.com','123456','Yassine Bounou','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY047','lamela@league.com','123456','Erik Lamela','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY048','navas@league.com','123456','Jesus Navas','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY049','freeagent1@league.com','123456','Free Agent One','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_PLY050','freeagent2@league.com','123456','Free Agent Two','player','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_REF001','ref.oliver@league.com','123456','Michael Oliver','referee','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_REF002','ref.taylor@league.com','123456','Anthony Taylor','referee','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_REF003','ref.lahoz@league.com','123456','Mateu Lahoz','referee','2025-12-14 08:26:05','2025-12-14 08:26:05'),('USR_REF004','ref.hernandez@league.com','123456','Jesus Gil Manzano','referee','2025-12-14 08:26:05','2025-12-14 08:26:05');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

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
/*!50001 VIEW `league_standings` AS select `t`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`t`.`league_ID` AS `league_ID`,`s`.`season_ID` AS `season_ID`,count((case when (((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` > `m`.`away_score`)) or ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` > `m`.`home_score`))) then 1 end)) AS `wins`,count((case when (`m`.`home_score` = `m`.`away_score`) then 1 end)) AS `draws`,count((case when (((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` < `m`.`away_score`)) or ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` < `m`.`home_score`))) then 1 end)) AS `losses`,coalesce(sum((case when (`m`.`home_team_ID` = `t`.`team_ID`) then `m`.`home_score` else `m`.`away_score` end)),0) AS `goals_for`,coalesce(sum((case when (`m`.`home_team_ID` = `t`.`team_ID`) then `m`.`away_score` else `m`.`home_score` end)),0) AS `goals_against`,((count((case when (((`m`.`home_team_ID` = `t`.`team_ID`) and (`m`.`home_score` > `m`.`away_score`)) or ((`m`.`away_team_ID` = `t`.`team_ID`) and (`m`.`away_score` > `m`.`home_score`))) then 1 end)) * 3) + count((case when (`m`.`home_score` = `m`.`away_score`) then 1 end))) AS `points` from ((`team` `t` left join `match` `m` on((((`m`.`home_team_ID` = `t`.`team_ID`) or (`m`.`away_team_ID` = `t`.`team_ID`)) and (`m`.`status` = 'completed')))) left join `season` `s` on((`m`.`season_ID` = `s`.`season_ID`))) group by `t`.`team_ID`,`t`.`name`,`t`.`league_ID`,`s`.`season_ID` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `match_view`
--

/*!50001 DROP VIEW IF EXISTS `match_view`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `match_view` AS select `match`.`match_ID` AS `match_ID`,`match`.`season_ID` AS `season_ID`,`match`.`league_ID` AS `league_ID`,`match`.`home_team_ID` AS `home_team_ID`,`match`.`away_team_ID` AS `away_team_ID`,`match`.`referee_ID` AS `referee_ID`,`match`.`match_day` AS `match_day`,`match`.`match_month` AS `match_month`,`match`.`match_year` AS `match_year`,`match`.`match_week` AS `match_week`,`match`.`home_score` AS `home_score`,`match`.`away_score` AS `away_score`,`match`.`status` AS `status`,`match`.`home_lineup_submitted` AS `home_lineup_submitted`,`match`.`away_lineup_submitted` AS `away_lineup_submitted`,`match`.`is_reported` AS `is_reported`,`match`.`created_at` AS `created_at`,`match`.`updated_at` AS `updated_at` from `match` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `player_season_stats`
--

/*!50001 DROP VIEW IF EXISTS `player_season_stats`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`user`@`%` SQL SECURITY DEFINER */
/*!50001 VIEW `player_season_stats` AS select `p`.`player_ID` AS `player_ID`,`p`.`user_ID` AS `user_ID`,`u`.`user_name` AS `player_name`,`p`.`team_ID` AS `team_ID`,`t`.`name` AS `team_name`,`s`.`season_ID` AS `season_ID`,`s`.`league_ID` AS `league_ID`,count(distinct `ml`.`match_ID`) AS `matches_played`,coalesce(sum((case when (`me`.`event_type` = 'goal') then 1 else 0 end)),0) AS `goals`,coalesce(sum((case when (`me`.`event_type` = 'assist') then 1 else 0 end)),0) AS `assists`,coalesce(sum((case when (`me`.`event_type` = 'yellow_card') then 1 else 0 end)),0) AS `yellow_cards`,coalesce(sum((case when (`me`.`event_type` = 'red_card') then 1 else 0 end)),0) AS `red_cards`,coalesce(sum((case when (`me`.`event_type` = 'corner') then 1 else 0 end)),0) AS `corners`,coalesce(sum((case when (`me`.`event_type` = 'throw_in') then 1 else 0 end)),0) AS `throw_ins` from ((((((`player` `p` join `user` `u` on((`p`.`user_ID` = `u`.`user_ID`))) left join `team` `t` on((`p`.`team_ID` = `t`.`team_ID`))) left join `match_lineup` `ml` on((`p`.`player_ID` = `ml`.`player_ID`))) left join `match` `m` on(((`ml`.`match_ID` = `m`.`match_ID`) and (`m`.`status` = 'completed')))) left join `season` `s` on((`m`.`season_ID` = `s`.`season_ID`))) left join `match_event` `me` on(((`p`.`player_ID` = `me`.`player_ID`) and (`me`.`match_ID` = `m`.`match_ID`)))) group by `p`.`player_ID`,`p`.`user_ID`,`u`.`user_name`,`p`.`team_ID`,`t`.`name`,`s`.`season_ID`,`s`.`league_ID` */;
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

-- Dump completed on 2025-12-14 17:18:00
