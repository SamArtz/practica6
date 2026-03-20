"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const EsquemaReserva = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio."),
  correo: z.string().email("El correo no es válido."),
  fecha: z.string().min(1, "La fecha es obligatoria."),
  servicioId: z.coerce.number({ message: "Debe seleccionar un servicio." }),
});

export async function crearReserva(_estadoPrevio: any, formData: FormData) {
  const campos = EsquemaReserva.safeParse({
    nombre: formData.get("nombre"),
    correo: formData.get("correo"),
    fecha: formData.get("fecha"),
    servicioId: formData.get("servicioId"),
  });

  if (!campos.success) {
    return {
      errores: campos.error.flatten().fieldErrors,
      mensaje: "Error de validación.",
    };
  }

  const fechaInicioNueva = new Date(campos.data.fecha);

  if (isNaN(fechaInicioNueva.getTime())) {
    return {
      errores: { fecha: ["La fecha no es válida."] },
      mensaje: "Error de validación.",
    };
  }

  const servicio = await prisma.servicio.findUnique({
    where: { id: campos.data.servicioId },
  });

  if (!servicio) {
    return {
      errores: { servicioId: ["El servicio seleccionado no existe."] },
      mensaje: "Error de validación.",
    };
  }

  const fechaFinNueva = new Date(
    fechaInicioNueva.getTime() + servicio.duracion * 60 * 1000
  );

  const reservasMismoServicio = await prisma.reserva.findMany({
    where: {
      servicioId: campos.data.servicioId,
    },
    include: {
      servicio: true,
    },
  });

  const hayConflicto = reservasMismoServicio.some((reserva) => {
    const fechaInicioExistente = new Date(reserva.fecha);
    const fechaFinExistente = new Date(
      fechaInicioExistente.getTime() + reserva.servicio.duracion * 60 * 1000
    );

    return (
      fechaInicioExistente < fechaFinNueva &&
      fechaFinExistente > fechaInicioNueva
    );
  });

  if (hayConflicto) {
    return {
      errores: {
        fecha: ["Ya existe una reserva para este servicio en ese horario."],
      },
      mensaje: "Conflicto de horario.",
    };
  }

  await prisma.reserva.create({
    data: {
      nombre: campos.data.nombre,
      correo: campos.data.correo,
      fecha: fechaInicioNueva,
      servicioId: campos.data.servicioId,
    },
  });

  revalidatePath("/reservas");
  redirect("/reservas");
}

export async function cancelarReserva(id: number) {
  try {
    await prisma.reserva.update({
      where: { id },
      data: { estado: "cancelada" },
    });

    revalidatePath("/reservas");
    return { exito: true };
  } catch {
    return { exito: false, mensaje: "No se pudo cancelar la reserva." };
  }
}

export async function confirmarReserva(id: number) {
  try {
    await prisma.reserva.update({
      where: { id },
      data: { estado: "confirmada" },
    });

    revalidatePath("/reservas");
    return { exito: true };
  } catch {
    return { exito: false, mensaje: "No se pudo confirmar la reserva." };
  }
}