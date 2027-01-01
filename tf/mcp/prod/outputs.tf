output config {
	sensitive = true
  value = local.config
}

output mcp_password {
	sensitive = true
	value = random_password.mcp_password.result
}
