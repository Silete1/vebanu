# How the server is reached, for deploy.sh and live.sh. Port 22 is open on the private network only.
HOST="${ANU_WEBSITE_SSH:-anu-operator@10.8.0.1}"
KEY="${ANU_WEBSITE_KEY:-/home/lenovo/.ssh/anu_cloud_ed25519}"
# One connection; what comes on stdin goes along. The key lives in WSL (see README.md).
on_server() {
  (cd "$HOME" && MSYS_NO_PATHCONV=1 wsl.exe -d Ubuntu -- ssh -o BatchMode=yes -o ConnectTimeout=20 -i "$KEY" -o IdentitiesOnly=yes "$HOST" "$1")
}
