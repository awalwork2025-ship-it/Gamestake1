# RDS PostgreSQL Database
# 
# Security choices:
# - Database in private subnet (no direct internet access)
# - Encrypted at rest
# - Automated backups enabled
# - Multi-AZ for high availability (production)

resource "aws_db_subnet_group" "main" {
  name       = "${var.app_name}-db-subnet-group"
  subnet_ids = aws_subnet.private[*].id

  tags = {
    Name = "${var.app_name}-db-subnet-group"
  }
}

resource "aws_security_group" "rds" {
  name        = "${var.app_name}-rds-sg"
  description = "Security group for RDS PostgreSQL"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "PostgreSQL from ECS"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.app_name}-rds-sg"
  }
}

resource "aws_db_instance" "main" {
  identifier             = "${var.app_name}-db"
  engine                 = "postgres"
  engine_version         = "15.4"
  instance_class         = var.db_instance_class
  allocated_storage     = var.db_allocated_storage
  storage_encrypted       = true
  db_name                = "gamestake1"
  username               = "gamestake1"
  password               = var.db_password # Set via TF_VAR_db_password or secrets manager
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  
  # Backup configuration
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "mon:04:00-mon:05:00"
  
  # High availability (enable for production)
  multi_az = var.environment == "prod" ? true : false
  
  # Deletion protection (enable for production)
  deletion_protection = var.environment == "prod" ? true : false
  skip_final_snapshot = var.environment == "prod" ? false : true

  tags = {
    Name = "${var.app_name}-db"
  }
}

variable "db_password" {
  description = "RDS master password"
  type        = string
  sensitive   = true
  # Set via: export TF_VAR_db_password="your-secure-password"
}
