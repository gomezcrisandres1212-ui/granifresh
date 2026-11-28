package com.granizados.app.controller;

import com.granizados.app.model.Categoria;
import com.granizados.app.repository.CategoriaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/categorias")
@CrossOrigin(origins = "*")
public class AdminCategoriaController {

    private final CategoriaRepository categoriaRepository;

    public AdminCategoriaController(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @GetMapping
    public ResponseEntity<List<Categoria>> listarCategorias() {
        List<Categoria> lista = categoriaRepository.findAll();
        lista.sort((a, b) -> Integer.compare(a.getOrden(), b.getOrden()));
        return ResponseEntity.ok(lista);
    }

    @PostMapping
    public ResponseEntity<?> guardarCategoria(@RequestBody Categoria categoria) {
        if (categoria.getNombre() == null || categoria.getNombre().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "El nombre de la sección es obligatorio"));
        }
        if (categoria.getSlug() == null || categoria.getSlug().isBlank()) {
            String slug = categoria.getNombre().toLowerCase()
                    .replaceAll("[^a-z0-9\\s-]", "")
                    .replaceAll("\\s+", "-");
            if (slug.isBlank()) slug = "seccion-" + System.currentTimeMillis();
            categoria.setSlug(slug);
        }

        Categoria target = null;
        if (categoria.getId() != null && !categoria.getId().isBlank()) {
            target = categoriaRepository.findById(categoria.getId()).orElse(null);
        }
        if (target == null && categoria.getSlug() != null) {
            target = categoriaRepository.findBySlug(categoria.getSlug()).orElse(null);
        }

        if (target != null) {
            target.setNombre(categoria.getNombre());
            target.setSlug(categoria.getSlug());
            if (categoria.getDescripcion() != null) target.setDescripcion(categoria.getDescripcion());
            if (categoria.getIcono() != null && !categoria.getIcono().isBlank()) target.setIcono(categoria.getIcono());
            if (categoria.getOrden() > 0) target.setOrden(categoria.getOrden());
            target.setActivo(categoria.isActivo());
            Categoria guardada = categoriaRepository.save(target);
            return ResponseEntity.ok(Map.of("exito", true, "categoria", guardada));
        }

        categoria.setActivo(true);
        if (categoria.getOrden() == 0) {
            categoria.setOrden((int) categoriaRepository.count() + 1);
        }
        if (categoria.getIcono() == null || categoria.getIcono().isBlank()) {
            categoria.setIcono("🏷️");
        }
        Categoria guardada = categoriaRepository.save(categoria);
        return ResponseEntity.ok(Map.of("exito", true, "categoria", guardada));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizarCategoria(@PathVariable String id, @RequestBody Categoria categoria) {
        categoria.setId(id);
        return guardarCategoria(categoria);
    }

    @DeleteMapping("/{idOrSlug}")
    public ResponseEntity<?> eliminarCategoria(@PathVariable String idOrSlug) {
        Optional<Categoria> existente = categoriaRepository.findById(idOrSlug);
        if (existente.isEmpty()) {
            existente = categoriaRepository.findBySlug(idOrSlug);
        }
        if (existente.isPresent()) {
            categoriaRepository.delete(existente.get());
            return ResponseEntity.ok(Map.of("exito", true, "mensaje", "Sección eliminada con éxito"));
        }
        return ResponseEntity.notFound().build();
    }
}

