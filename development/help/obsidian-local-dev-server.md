# Obsidian Local Development Server

Serve Transcript Studio builds to mobile devices without Nginx, Docker, or GitHub Releases.

## 1. Check Python

```bash
python3 --version
```

If Python is not installed on macOS:

```bash
brew install python
```

## 2. Start the HTTP server

From the plugin build directory:

```bash
python3 -m http.server 7080 --bind 0.0.0.0
```

Or specify the build directory explicitly:

```bash
python3 -m http.server 7080 --bind 0.0.0.0 --directory /path/to/build
```

The directory should contain:

```text
main.js
manifest.json
styles.css
```

## 3. Find your Mac's local IP address

```bash
ipconfig getifaddr en0
```

## 4. Access the server from a mobile device

Open the following URL in your mobile browser, replacing the example IP address with your Mac's actual IP address:

```text
http://192.168.1.2:7080/
```

Direct file URLs:

```text
http://192.168.1.2:7080/main.js
http://192.168.1.2:7080/manifest.json
http://192.168.1.2:7080/styles.css
```

## 5. Run the server in the background (optional)

```bash
nohup python3 -m http.server 7080 \
  --bind 0.0.0.0 \
  --directory /path/to/build \
  > /tmp/transcript-dev.log 2>&1 &
echo $! > /tmp/transcript-dev.pid
```

View server logs:

```bash
tail -f /tmp/transcript-dev.log
```

## 6. Stop the server

For a foreground server, press `Ctrl+C`.

For a background server started as described above:

```bash
kill "$(cat /tmp/transcript-dev.pid)"
rm /tmp/transcript-dev.pid
```

## Important notes

- The server does not need to be restarted after rebuilding the plugin.
- The Mac and mobile device must have network access to each other.
- Allow incoming connections through the macOS firewall if necessary.
- Serve only the build directory, not the entire repository.
- Do not expose the server to the public internet. It has no authentication or HTTPS.
- Python handles file delivery only. Installing and reloading the plugin in Obsidian Mobile requires a separate mechanism.

**Requirements:** Python 3 and the existing plugin build process.
