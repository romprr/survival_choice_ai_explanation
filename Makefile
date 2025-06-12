init:
	docker-compose up --build -d

start:
	docker-compose up -d

down:
	docker-compose down

shell:
	docker-compose exec frontend sh
