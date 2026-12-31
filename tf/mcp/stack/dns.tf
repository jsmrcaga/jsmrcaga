resource cloudflare_dns_record mcp_host {
  zone_id = var.cloudflare.zone_id
  content = var.cloudflare.destination
  name = var.host
  type = "CNAME"
  ttl = 3600
}
