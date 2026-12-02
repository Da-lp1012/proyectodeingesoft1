-- -----------------------------------------------------------------------------
-- tarjetas: nodos del arbol de proyecto (RF-ARB-07).
--   * padre_id: autorreferencia. NULL = tarea raiz.
--       ON DELETE SET NULL -> al borrar un nodo, sus subtareas directas pasan a
--       ser tareas raiz (padre_id = NULL). NO hay cascada (RN-14: "eliminar un
--       padre libera a sus hijas"). La relacion es asociacion, no composicion.
--   * responsable_id: membresia responsable, opcional.
--   * columna: estado kanban. CHECK con los 3 valores EXACTOS del modelo E-R;
--       este es el contrato que usa la regla RN-12 de T2.1 (WHERE columna <> 'hecho').
--       Estos valores (por_hacer / en_progreso / hecho) son internos del servidor:
--       el contrato de la API solo expone los valores de la Sección 5, y la
--       traducción vive en PgCardRepository (Column <-> columna).
-- Se omiten las FK opcionales del E-R que apuntan a modulos aun inexistentes
-- (mensaje_origen_id, encuesta_origen_id); se agregaran cuando esos modulos existan.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tarjetas (
    id              uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    equipo_id       uuid         NOT NULL REFERENCES equipos (id)    ON DELETE CASCADE,
    padre_id        uuid         REFERENCES tarjetas (id)            ON DELETE SET NULL,
    responsable_id  uuid         REFERENCES membresias (id)          ON DELETE SET NULL,
    titulo          varchar(200) NOT NULL,
    descripcion     text,
    columna         varchar(20)  NOT NULL DEFAULT 'por_hacer'
                    CHECK (columna IN ('por_hacer', 'en_progreso', 'hecho')),
    posicion        integer      NOT NULL DEFAULT 0,
    fecha_limite    date,
    color           varchar(20),
    -- Una tarjeta no puede ser su propia madre (ciclo trivial de longitud 1).
    -- Los ciclos mas largos (A->B->A) NO se cubren aqui; eso es logica de
    -- servicio (RN-11: el arbol no admite ciclos).
    CONSTRAINT ck_tarjetas_padre_distinto CHECK (padre_id IS NULL OR padre_id <> id)
);
