locals {
  project_name = "sre-order-platform"
  environment  = "learning"

  common_tags = {
    Project     = local.project_name
    Environment = local.environment
    ManagedBy   = "Terraform"
  }
}