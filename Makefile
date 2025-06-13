init:
	docker-compose up --build -d

start:
	docker-compose up -d

down:
	docker-compose down

shell:
	docker-compose exec frontend sh

build:
	docker-compose build frontend-prod

.PHONY: init start down shell build