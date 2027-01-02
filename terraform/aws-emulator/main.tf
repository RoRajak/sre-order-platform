
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  shared_credentials_files = [
    pathexpand("~/.aws/emulator/9297/emulator_credentials")
  ]

  shared_config_files = [
    pathexpand("~/.aws/emulator/9297/config")
  ]

  profile = "default"

  custom_ca_bundle = pathexpand(
    "~/.aws/emulator/9297/ca.pem"
  )

  s3_use_path_style = true

  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
  skip_region_validation      = true

  endpoints {
    s3  = "https://127.0.0.1:9297"
    sts = "https://127.0.0.1:9297"
  }
}

resource "aws_s3_bucket" "project_bucket" {
  bucket = var.bucket_name

  tags = merge(local.common_tags, {
    Name = var.bucket_name
  })
  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "project_bucket_versioning" {
  bucket = aws_s3_bucket.project_bucket.id

  versioning_configuration {
    status = "Enabled"
  }
}

output "bucket_name" {
  value = aws_s3_bucket.project_bucket.bucket
}
output "existing_bucket_arn" {
  description = "ARN of the existing S3 bucket"
  value       = data.aws_s3_bucket.existing_bucket.arn
}
data "aws_s3_bucket" "existing_bucket" {
  bucket = aws_s3_bucket.project_bucket.bucket
}