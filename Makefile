SHELL := /usr/bin/env bash

.PHONY: up wait down logs migrate seed db-setup bootstrap

up:
	docker compose up -d postgres redis

wait:
	bash ./scripts/wait-for-services.sh

down:
	docker compose down

logs:
	docker compose logs -f postgres redis

migrate:
	npm run prisma:migrate:deploy

seed:
	npm run prisma:seed

db-setup:
	npm run prisma:generate
	npm run prisma:migrate:deploy
	npm run prisma:seed

bootstrap: up wait db-setup
	@echo "Local bootstrap completed"
