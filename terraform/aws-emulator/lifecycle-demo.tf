resource "terraform_data" "lifecycle_demo" {
  input = "version-3"

  triggers_replace = [
    "version-2"
  ]

  lifecycle {
    create_before_destroy = true
    ignore_changes        = [input]
  }
}

output "lifecycle_demo_value" {
  value = terraform_data.lifecycle_demo.output
}