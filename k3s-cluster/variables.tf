variable kubernetes_config {
	type = string
}

variable pihole {
	type = object({
		password = string	
	})
}

variable plex {
	type = object({
		claim_token = string
		telegram = object({
	    bot_token = string
	    chat_id = string
	    topic_id = string
	  })
	})
}

variable cloudflare {
	type = object({
		api_token = string
	})
}

variable atlantis {
	type = object({
		api_secret = string,
		web_username = string,
		web_password = string
	})

	sensitive = true
}

variable ddclient {
	type = object({
		cloudflare_password = string
	})
}

variable alloy {
  sensitive = true
	type = object({
		prometheus_auth = object({
			username = string
			password = string
		})
	})
}

variable wireguard {
	type = object({
		ui_password = string
	})
	sensitive = true
}

variable prometheus {
	type = object({
		password = string
	})
	sensitive = true
}

variable glance {
	type = object({
		secret_key = string
	})
	sensitive = true
}

variable homedash {
	sensitive = true
	type = object({
		secrets = object({
			UNIFI_LOCAL_ENDPOINT = string
			UNIFI_LOCAL_API_KEY = string
		})

		kube = object({
			ca_data = string
			server_address = string
		})

		github = object({
			username = string
			token = string
		})
	})
}
