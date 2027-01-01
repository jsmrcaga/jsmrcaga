locals {
  config = {
    api = {
      api_key = random_password.api_key.result
    }

    auth = {
      jwt_secret_key = random_password.jwt.result
      quick_auth     = false
    }

    oauth = {
      resource_name = "jo/mcp"
      clients = [
        {
          name          = "Google Gemini"
          client_id     = random_uuid.gemini.result
          client_secret = random_password.gemini.result
          redirect_uris = ["https://oauth-redirect.googleusercontent.com/r/user_bound_custom-mcp-3104624884c78969ad051000"]
        },
        {
          name          = "Raycast"
          client_id     = random_uuid.raycast.result
          client_secret = random_password.raycast.result
          redirect_uris = ["https://raycast.com/redirect?packageName=Homelab"]
        }
      ]
    }

    torrents = {
      enabled          = true
      transmission_url = "http://transmission.plex.svc.cluster.local:9091/transmission/rpc"
      movies_dir       = "/etc/media/movies"
      series_dir       = "/etc/media/series"
    }

    mcp = {
      server = {
        name    = "mcp"
        version = "0.0.1"
      }
      tools = {
        tasks = {
          database = "/db/tasks/tasks.db"
        }
      }
    }
  }
}
