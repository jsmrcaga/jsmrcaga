resource kubernetes_secret_v1 transmission_telegram {
  metadata {
    name      = "transmission-telegram"
    namespace = local.namespace
  }

  data = {
    TELEGRAM_BOT_TOKEN = var.telegram.bot_token
    TELEGRAM_CHAT_ID = var.telegram.chat_id
    TELEGRAM_TOPIC_ID = var.telegram.topic_id
  }
}

resource kubernetes_config_map_v1 transmission_config {
  metadata {
    name = "transmission-config"
    namespace = local.namespace
  }

  data = {
    # Transmission 4.x still defaults to kebab-case (snake_case becomes
    # default in v5),
    # and linuxserver's 4.1.5 init-transmission-config script
    # hardcodes jq against kebab-case keys :rolling_eyes:
    "settings" = jsonencode({
      "rpc-enabled"            = true
      "incomplete-dir-enabled" = false

      # Disable seeding because we are rats
      "ratio-limit-enabled"        = true
      "ratio-limit"                = 0
      "idle-seeding-limit-enabled" = true
      "idle-seeding-limit"         = 0

      # Whitelistin
      # linuxserver/transmission forces the values from the env or "false"
      # so we need to put them in the env too :rolling_eyes:
      "rpc-host-whitelist-enabled" = true
      "rpc-host-whitelist"         = "transmission.plex.svc.cluster.local"
      "rpc-whitelist-enabled"      = false

      # Ports (also mirrored via PEERPORT env var in stateful_set.tf)
      "peer-port"                 = local.transmission_ports.peer_port
      "peer-port-random-on-start" = false
      "port-forwarding-enabled"   = false

      # Completion notification hook
      "script-torrent-done-enabled"  = true
      "script-torrent-done-filename" = "/config/notify-telegram.sh"
    })

    "notify-telegram.sh" = <<-EOF
      #!/usr/bin/env bash
      set -euo pipefail

      if [[ -z "$${TELEGRAM_BOT_TOKEN:-}" || -z "$${TELEGRAM_CHAT_ID:-}" ]]; then
        echo "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID" >&2
        exit 1
      fi

      MESSAGE="Torrent finished: $${TR_TORRENT_NAME:-unknown}
      Dir: $${TR_TORRENT_DIR:-unknown}"

      ARGS=(
        --data-urlencode "chat_id=$${TELEGRAM_CHAT_ID}"
        --data-urlencode "text=$${MESSAGE}"
      )
      if [[ -n "$${TELEGRAM_TOPIC_ID:-}" ]]; then
        ARGS+=(--data-urlencode "message_thread_id=$${TELEGRAM_TOPIC_ID}")
      fi

      curl -fsS -X POST "https://api.telegram.org/bot$${TELEGRAM_BOT_TOKEN}/sendMessage" "$${ARGS[@]}" >/dev/null
    EOF
  }
}

resource kubernetes_persistent_volume_claim_v1 transmission_config {
  metadata {
    name = "transmission-config-claim"
    namespace = local.namespace
  }

  spec {
    access_modes = ["ReadWriteOnce"]
    storage_class_name = "longhorn"

    resources {
      requests = {
        storage = "100Mi"
      }
    }
  }
}

resource kubernetes_service_v1 transmission {
  metadata {
    name = "transmission"
    namespace = local.namespace
  }

  spec {
    type = "ClusterIP"

    selector = {
      app = local.name
    }

    port {
      name = "transmission-rpc"
      port = 9091
      target_port = 9091
      protocol = "TCP"
    }
  }
}
resource kubernetes_service_v1 transmission_peers {
  metadata {
    name = "transmission-peers"
    namespace = local.namespace
  }

  spec {
    type = "NodePort"

    selector = {
      app = local.name
    }

    port {
      name = "transmission-peer-tcp"
      port = local.transmission_ports.peer_port
      target_port = local.transmission_ports.peer_port
      protocol = "TCP"
    }

    port {
      name = "transmission-peer-udp"
      port = local.transmission_ports.peer_port
      target_port = local.transmission_ports.peer_port
      protocol = "UDP"
    }
  }
}
