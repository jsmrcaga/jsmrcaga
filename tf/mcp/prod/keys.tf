resource random_password jwt {
	length = 32
}

resource random_password api_key {
  length = 32
}

resource random_password mcp_password {
	length = 32
}
