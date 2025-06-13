init:
	docker-compose up --build -d

start:
	docker-compose up -d

down:
	docker-compose down

shell:
	docker-compose exec frontend sh

build:
	docker-compose up --build -d frontend-prod

start-prod:
	docker-compose up -d frontend-prod

stop-prod:
	docker-compose stop frontend-prod