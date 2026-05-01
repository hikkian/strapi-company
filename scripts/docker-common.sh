#!/usr/bin/env bash

resolve_compose_project_name() {
  local project_name="${COMPOSE_PROJECT_NAME:-}"

  if [[ -n "$project_name" ]]; then
    printf '%s\n' "$project_name"
    return 0
  fi

  local container_name
  for container_name in company-postgres company-strapi company-frontend company-qdrant; do
    project_name="$(docker inspect -f '{{ index .Config.Labels "com.docker.compose.project" }}' "$container_name" 2>/dev/null || true)"
    if [[ -n "$project_name" ]]; then
      printf '%s\n' "$project_name"
      return 0
    fi
  done

  return 0
}

compose_cmd() {
  local project_name
  project_name="$(resolve_compose_project_name)"

  if [[ -n "$project_name" ]]; then
    docker compose -p "$project_name" "$@"
    return 0
  fi

  docker compose "$@"
}