variable "bucket_name" {
  description = "Name of the S3 bucket"
  type        = string
  default     = "sre-platform-terraform-bucket"
}

variable "aws_region" {
  description = "AWS region for the project"
  type        = string
  default     = "us-east-1"
}