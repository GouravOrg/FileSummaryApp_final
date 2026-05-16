#!/usr/bin/env bash
# =============================================================================
# UiPath NPM Supply-Chain Compromise Checker
# Incident: Mini Shai-Hulud / TeamPCP — 2026-05-11 21:00 UTC burst
# Checks for any of the 61 affected @uipath/* package versions in:
#   - package.json
#   - package-lock.json / npm-shrinkwrap.json
#   - yarn.lock
#   - node_modules (installed versions)
# =============================================================================

RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

# --- Affected package@version pairs ---
declare -A AFFECTED=(
  ["@uipath/ap-chat"]="1.5.7"
  ["@uipath/flow-tool"]="1.0.2"
  ["@uipath/solutionpackager-sdk"]="1.0.11"
  ["@uipath/case-tool"]="1.0.1"
  ["@uipath/agent-sdk"]="1.0.2"
  ["@uipath/maestro-tool"]="1.0.1"
  ["@uipath/robot"]="1.3.4"
  ["@uipath/vss"]="0.1.6"
  ["@uipath/integrationservice-tool"]="1.0.2"
  ["@uipath/solution-tool"]="1.0.1"
  ["@uipath/agent-tool"]="1.0.1"
  ["@uipath/maestro-sdk"]="1.0.1"
  ["@uipath/access-policy-sdk"]="0.3.1"
  ["@uipath/packager-tool-workflowcompiler"]="0.0.16"
  ["@uipath/rpa-tool"]="0.9.5"
  ["@uipath/data-fabric-tool"]="1.0.2"
  ["@uipath/project-packager"]="1.1.16"
  ["@uipath/widget.sdk"]="1.2.3"
  ["@uipath/orchestrator-tool"]="1.0.1"
  ["@uipath/common"]="1.0.1"
  ["@uipath/packager-tool-connector"]="0.0.19"
  ["@uipath/functions-tool"]="1.0.1"
  ["@uipath/tasks-tool"]="1.0.1"
  ["@uipath/cli"]="1.0.1"
  ["@uipath/packager-tool-flow"]="0.0.19"
  ["@uipath/test-manager-tool"]="1.0.2"
  ["@uipath/integrationservice-sdk"]="1.0.2"
  ["@uipath/packager-tool-apiworkflow"]="0.0.19"
  ["@uipath/solutionpackager-tool-core"]="0.0.34"
  ["@uipath/insights-sdk"]="1.0.1"
  ["@uipath/vertical-solutions-tool"]="1.0.1"
  ["@uipath/rpa-legacy-tool"]="1.0.1"
  ["@uipath/insights-tool"]="1.0.1"
  ["@uipath/solution-packager"]="0.0.35"
  ["@uipath/auth"]="1.0.1"
  ["@uipath/api-workflow-tool"]="1.0.1"
  ["@uipath/llmgw-tool"]="1.0.1"
  ["@uipath/resources-tool"]="0.1.11"
  ["@uipath/packager-tool-workflowcompiler-browser"]="0.0.34"
  ["@uipath/ui-widgets-multi-file-upload"]="1.0.1"
  ["@uipath/platform-tool"]="1.0.1"
  ["@uipath/codedagents-tool"]="0.1.12"
  ["@uipath/admin-tool"]="0.1.1"
  ["@uipath/telemetry"]="0.0.7"
  ["@uipath/codedagent-tool"]="1.0.1"
  ["@uipath/resourcecatalog-tool"]="0.1.1"
  ["@uipath/codedapp-tool"]="1.0.1"
  ["@uipath/aops-policy-tool"]="0.3.1"
  ["@uipath/resource-tool"]="1.0.1"
  ["@uipath/identity-tool"]="0.1.1"
  ["@uipath/gov-tool"]="0.3.1"
  ["@uipath/access-policy-tool"]="0.3.1"
  ["@uipath/packager-tool-bpmn"]="0.0.9"
  ["@uipath/packager-tool-case"]="0.0.9"
  ["@uipath/packager-tool-webapp"]="1.0.6"
  ["@uipath/traces-tool"]="1.0.1"
  ["@uipath/packager-tool-functions"]="0.1.1"
  ["@uipath/docsai-tool"]="1.0.1"
  ["@uipath/filesystem"]="1.0.1"
  ["@uipath/context-grounding-tool"]="0.1.1"
  ["@uipath/uipath-python-bridge"]="1.0.1"
)

HITS=()
SCAN_ROOT="${1:-.}"

echo ""
echo -e "${BOLD}${CYAN}================================================${NC}"
echo -e "${BOLD}${CYAN}  UiPath NPM Supply-Chain Compromise Checker${NC}"
echo -e "${BOLD}${CYAN}  Incident: 2026-05-11 21:00 UTC${NC}"
echo -e "${BOLD}${CYAN}================================================${NC}"
echo -e "  Scanning: ${BOLD}$(realpath "$SCAN_ROOT")${NC}"
echo ""

# --- Helper: record a hit ---
record_hit() {
  local pkg="$1" ver="$2" src="$3"
  HITS+=("${pkg}@${ver} [${src}]")
  echo -e "  ${RED}[HIT]${NC} ${BOLD}${pkg}@${ver}${NC}  ← ${src}"
}

# --- 1. Scan node_modules (installed versions via package.json inside each pkg) ---
echo -e "${YELLOW}[1/4] Scanning node_modules ...${NC}"
for pkg in "${!AFFECTED[@]}"; do
  affected_ver="${AFFECTED[$pkg]}"
  # Convert scoped package name to path: @uipath/foo -> @uipath/foo
  pkg_path="${SCAN_ROOT}/node_modules/${pkg}/package.json"
  if [[ -f "$pkg_path" ]]; then
    installed_ver=$(grep '"version"' "$pkg_path" | head -1 | sed 's/.*"version": *"\([^"]*\)".*/\1/')
    if [[ "$installed_ver" == "$affected_ver" ]]; then
      record_hit "$pkg" "$installed_ver" "node_modules"
    fi
  fi
done

# Also do a recursive find for deeply nested node_modules
while IFS= read -r pkg_json; do
  pkg_name=$(grep '"name"' "$pkg_json" 2>/dev/null | head -1 | sed 's/.*"name": *"\([^"]*\)".*/\1/')
  pkg_ver=$(grep '"version"' "$pkg_json" 2>/dev/null | head -1 | sed 's/.*"version": *"\([^"]*\)".*/\1/')
  if [[ -n "$pkg_name" && -n "$pkg_ver" ]]; then
    affected_ver="${AFFECTED[$pkg_name]}"
    if [[ -n "$affected_ver" && "$pkg_ver" == "$affected_ver" ]]; then
      # Avoid double-reporting top-level hits already caught above
      if [[ "$pkg_json" != "${SCAN_ROOT}/node_modules/${pkg_name}/package.json" ]]; then
        record_hit "$pkg_name" "$pkg_ver" "nested node_modules: $pkg_json"
      fi
    fi
  fi
done < <(find "$SCAN_ROOT/node_modules" -name "package.json" -path "*/@uipath/*/package.json" 2>/dev/null)

# --- 2. Scan package-lock.json / npm-shrinkwrap.json ---
echo -e "${YELLOW}[2/4] Scanning package-lock.json / shrinkwrap ...${NC}"
for lockfile in "${SCAN_ROOT}/package-lock.json" "${SCAN_ROOT}/npm-shrinkwrap.json"; do
  if [[ -f "$lockfile" ]]; then
    for pkg in "${!AFFECTED[@]}"; do
      affected_ver="${AFFECTED[$pkg]}"
      # Look for "node_modules/@uipath/foo": { "version": "x.y.z" }
      if grep -q "\"${pkg}\"" "$lockfile" 2>/dev/null; then
        # Extract version lines near the package name
        match=$(python3 -c "
import json, sys
try:
    data = json.load(open('$lockfile'))
    pkgs = data.get('packages', {})
    key = 'node_modules/$pkg'
    if key in pkgs:
        print(pkgs[key].get('version',''))
    # Also check dependencies (lockfile v1)
    deps = data.get('dependencies', {})
    parts = '$pkg'.split('/')
    node = deps
    for p in parts:
        node = node.get(p, {}) if isinstance(node, dict) else {}
    if node:
        print(node.get('version',''))
except: pass
" 2>/dev/null)
        if [[ "$match" == "$affected_ver" ]]; then
          record_hit "$pkg" "$affected_ver" "$(basename $lockfile)"
        fi
      fi
    done
  fi
done

# --- 3. Scan yarn.lock ---
echo -e "${YELLOW}[3/4] Scanning yarn.lock ...${NC}"
if [[ -f "${SCAN_ROOT}/yarn.lock" ]]; then
  for pkg in "${!AFFECTED[@]}"; do
    affected_ver="${AFFECTED[$pkg]}"
    # yarn.lock format: "@uipath/foo@...": \n  version "x.y.z"
    if grep -A2 "\"${pkg}@" "${SCAN_ROOT}/yarn.lock" 2>/dev/null | grep -q "version \"${affected_ver}\""; then
      record_hit "$pkg" "$affected_ver" "yarn.lock"
    fi
  done
fi

# --- 4. Scan package.json declared dependencies ---
echo -e "${YELLOW}[4/4] Scanning package.json dependencies ...${NC}"
if [[ -f "${SCAN_ROOT}/package.json" ]]; then
  for pkg in "${!AFFECTED[@]}"; do
    affected_ver="${AFFECTED[$pkg]}"
    # Match exact version, ^version, ~version
    if grep -E "\"${pkg}\"[[:space:]]*:[[:space:]]*\"[~^]?${affected_ver}\"" "${SCAN_ROOT}/package.json" 2>/dev/null | grep -q .; then
      record_hit "$pkg" "$affected_ver" "package.json"
    fi
  done
fi

# --- Summary ---
echo ""
echo -e "${BOLD}${CYAN}================================================${NC}"
echo -e "${BOLD}  RESULTS${NC}"
echo -e "${BOLD}${CYAN}================================================${NC}"

if [[ ${#HITS[@]} -eq 0 ]]; then
  echo -e "${GREEN}  ✔  No affected package versions found.${NC}"
  echo ""
  echo -e "  If your developers ran 'npm install' between 2026-05-11 21:00–22:00 UTC,"
  echo -e "  also check CI/CD build artifact caches and Docker layer caches manually."
else
  echo -e "${RED}  ✖  ${#HITS[@]} affected package(s) detected — TREAT HOST AS COMPROMISED${NC}"
  echo ""
  for hit in "${HITS[@]}"; do
    echo -e "    ${RED}•${NC} ${hit}"
  done
  echo ""
  echo -e "${BOLD}${RED}  IMMEDIATE ACTIONS REQUIRED:${NC}"
  echo -e "  1. Rotate ALL secrets/credentials accessible from this environment"
  echo -e "     (npm tokens, CI/CD secrets, cloud provider keys, API tokens, .env files)"
  echo -e "  2. Revoke and reissue any tokens that were present during the exposure window"
  echo -e "  3. Check for outbound connections to: filev2.getsession[.]org"
  echo -e "  4. Run 'npm install' again after clearing node_modules to pull clean versions"
  echo -e "  5. Report to your security team immediately"
fi

echo ""
echo -e "  Exposure window: ${BOLD}2026-05-11 21:00 UTC → 2026-05-12 03:30 UTC${NC}"
echo -e "  IOC domain:      ${BOLD}filev2.getsession[.]org${NC}"
echo ""