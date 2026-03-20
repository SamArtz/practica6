CREATE DATABASE panel_reservas;
USE panel_reservas;

CREATE TABLE "Servicio" (
 "id" SERIAL PRIMARY KEY,
 "nombre" VARCHAR(100) NOT NULL,
 "descripcion" TEXT,
 "duracion" INTEGER NOT NULL,
 "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Reserva" (
 "id" SERIAL PRIMARY KEY,
 "nombre" VARCHAR(100) NOT NULL,
 "correo" VARCHAR(150) NOT NULL,
 "fecha" TIMESTAMP NOT NULL,
 "estado" VARCHAR(20) NOT NULL DEFAULT 'pendiente',
 "servicioId" INTEGER NOT NULL REFERENCES "Servicio"("id") ON DELETE CASCADE,
 "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);