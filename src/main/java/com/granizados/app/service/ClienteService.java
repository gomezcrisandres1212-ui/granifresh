package com.granizados.app.service;

import com.granizados.app.dto.AjustePuntosDTO;
import com.granizados.app.dto.ClienteLoginDTO;
import com.granizados.app.dto.ClienteRegistroDTO;
import com.granizados.app.dto.ClienteResponseDTO;
import com.granizados.app.model.Cliente;
import com.granizados.app.model.ConfiguracionJuegos;
import com.granizados.app.model.Granizado;
import com.granizados.app.model.TransaccionPuntos;
import com.granizados.app.repository.ClienteRepository;
import com.granizados.app.repository.ConfiguracionJuegosRepository;
import com.granizados.app.repository.GranizadoRepository;
import com.granizados.app.repository.TransaccionPuntosRepository;
import com.granizados.app.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final TransaccionPuntosRepository transaccionRepository;
    private final ConfiguracionJuegosRepository configJuegosRepository;
    private final GranizadoRepository granizadoRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ClienteService(ClienteRepository clienteRepository,
                          TransaccionPuntosRepository transaccionRepository,
                          ConfiguracionJuegosRepository configJuegosRepository,
                          GranizadoRepository granizadoRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService) {
        this.clienteRepository = clienteRepository;
        this.transaccionRepository = transaccionRepository;
        this.configJuegosRepository = configJuegosRepository;
        this.granizadoRepository = granizadoRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public ClienteResponseDTO registrar(ClienteRegistroDTO dto) {
        if (dto.getNombre() == null || dto.getNombre().trim().length() < 2) {
            return new ClienteResponseDTO(false, null, "Por favor ingresa tu nombre completo.", null);
        }
        if (dto.getTelefono() == null || dto.getTelefono().trim().length() < 7) {
            return new ClienteResponseDTO(false, null, "Por favor ingresa un número de WhatsApp / teléfono válido.", null);
        }
        if (dto.getContrasena() == null || dto.getContrasena().trim().length() < 4) {
            return new ClienteResponseDTO(false, null, "La contraseña debe tener al menos 4 caracteres.", null);
        }
        if (dto.getDireccion() == null || dto.getDireccion().trim().length() < 4) {
            return new ClienteResponseDTO(false, null, "La dirección de entrega es obligatoria para tu cuenta.", null);
        }
        if (dto.getBarrio() == null || dto.getBarrio().trim().length() < 2) {
            return new ClienteResponseDTO(false, null, "El barrio es obligatorio.", null);
        }
        if (dto.getIndicaciones() == null || dto.getIndicaciones().trim().length() < 2) {
            return new ClienteResponseDTO(false, null, "Las indicaciones o punto de referencia son obligatorios.", null);
        }

        String telLimpio = dto.getTelefono().replaceAll("[^0-9]", "").trim();
        if (clienteRepository.existsByTelefono(telLimpio)) {
            return new ClienteResponseDTO(false, null, "Ya existe una cuenta con este número de WhatsApp. ¡Inicia sesión!", null);
        }

        ConfiguracionJuegos config = configJuegosRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> configJuegosRepository.save(new ConfiguracionJuegos()));

        Cliente cliente = new Cliente();
        cliente.setTelefono(telLimpio);
        cliente.setNombre(dto.getNombre().trim());
        cliente.setEmail(dto.getEmail() != null ? dto.getEmail().trim() : null);
        cliente.setContrasenaHash(passwordEncoder.encode(dto.getContrasena().trim()));
        cliente.setDireccionPredeterminada(dto.getDireccion().trim());
        cliente.setBarrioPredeterminado(dto.getBarrio().trim());
        cliente.setIndicacionesPredeterminadas(dto.getIndicaciones().trim());
        cliente.setLatitud(dto.getLatitud());
        cliente.setLongitud(dto.getLongitud());

        int puntosBienvenida = config.getPuntosBienvenidaRegistro();
        cliente.setGranipoints(puntosBienvenida);

        Cliente guardado = clienteRepository.save(cliente);

        if (puntosBienvenida > 0) {
            TransaccionPuntos trans = new TransaccionPuntos(
                    guardado.getId(),
                    guardado.getTelefono(),
                    guardado.getNombre(),
                    "REGALO_BIENVENIDA",
                    puntosBienvenida,
                    puntosBienvenida,
                    "🎉 ¡Bienvenido a GraniFresh! Regalo inicial de bienvenida en GraniPoints.",
                    null
            );
            transaccionRepository.save(trans);
        }

        String token = jwtService.generarToken(guardado.getTelefono(), "ROLE_CLIENTE");
        guardado.setContrasenaHash(null); // Ocultar hash

        return new ClienteResponseDTO(true, token, "¡Cuenta creada exitosamente! Has recibido tus GraniPoints de bienvenida.", guardado);
    }

    public ClienteResponseDTO login(ClienteLoginDTO dto) {
        if (dto.getTelefono() == null || dto.getContrasena() == null) {
            return new ClienteResponseDTO(false, null, "Número y contraseña requeridos.", null);
        }

        String telLimpio = dto.getTelefono().replaceAll("[^0-9]", "").trim();
        Optional<Cliente> opt = clienteRepository.findByTelefono(telLimpio);

        if (opt.isEmpty() || !passwordEncoder.matches(dto.getContrasena(), opt.get().getContrasenaHash())) {
            return new ClienteResponseDTO(false, null, "Número o contraseña incorrectos.", null);
        }

        Cliente cliente = opt.get();
        if (!cliente.isActivo()) {
            return new ClienteResponseDTO(false, null, "Esta cuenta ha sido pausada. Contacta al administrador.", null);
        }

        cliente.setUltimoLogin(new Date());
        clienteRepository.save(cliente);

        String token = jwtService.generarToken(cliente.getTelefono(), "ROLE_CLIENTE");
        cliente.setContrasenaHash(null);

        return new ClienteResponseDTO(true, token, "¡Bienvenido de vuelta a GraniFresh!", cliente);
    }

    public Optional<Cliente> obtenerPorTelefono(String telefono) {
        if (telefono == null) return Optional.empty();
        String telLimpio = telefono.replaceAll("[^0-9]", "").trim();
        return clienteRepository.findByTelefono(telLimpio).map(c -> {
            c.setContrasenaHash(null);
            return c;
        });
    }

    public Optional<Cliente> obtenerPorId(String id) {
        return clienteRepository.findById(id).map(c -> {
            c.setContrasenaHash(null);
            return c;
        });
    }

    public Cliente actualizarPerfil(String telefono, ClienteRegistroDTO dto) {
        String telLimpio = telefono.replaceAll("[^0-9]", "").trim();
        Cliente cliente = clienteRepository.findByTelefono(telLimpio)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado"));

        if (dto.getNombre() != null && !dto.getNombre().isBlank()) cliente.setNombre(dto.getNombre().trim());
        if (dto.getEmail() != null) cliente.setEmail(dto.getEmail().trim());
        if (dto.getDireccion() != null) cliente.setDireccionPredeterminada(dto.getDireccion().trim());
        if (dto.getBarrio() != null) cliente.setBarrioPredeterminado(dto.getBarrio().trim());
        if (dto.getIndicaciones() != null) cliente.setIndicacionesPredeterminadas(dto.getIndicaciones().trim());

        if (dto.getContrasena() != null && dto.getContrasena().trim().length() >= 4) {
            cliente.setContrasenaHash(passwordEncoder.encode(dto.getContrasena().trim()));
        }

        Cliente guardado = clienteRepository.save(cliente);
        guardado.setContrasenaHash(null);
        return guardado;
    }

    // ==========================================
    // MÉTODOS EXCLUSIVOS DE ADMINISTRACIÓN
    // ==========================================
    public List<Cliente> listarClientesAdmin(String buscar) {
        List<Cliente> lista;
        if (buscar != null && !buscar.isBlank()) {
            lista = clienteRepository.findByNombreContainingIgnoreCaseOrTelefonoContaining(buscar.trim(), buscar.trim());
        } else {
            lista = clienteRepository.findAllByOrderByFechaRegistroDesc();
        }
        lista.forEach(c -> c.setContrasenaHash(null));
        return lista;
    }

    public Cliente ajustarPuntosAdmin(String clienteId, AjustePuntosDTO dto) {
        Cliente cliente = clienteRepository.findById(clienteId)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado con id: " + clienteId));

        int puntosAjuste = dto.getPuntos();
        int saldoActual = cliente.getGranipoints();
        int nuevoSaldo = Math.max(0, saldoActual + puntosAjuste);
        int deltaReal = nuevoSaldo - saldoActual;

        cliente.setGranipoints(nuevoSaldo);
        Cliente guardado = clienteRepository.save(cliente);

        String motivo = dto.getMotivo() != null && !dto.getMotivo().isBlank()
                ? dto.getMotivo().trim()
                : "Ajuste manual de GraniPoints por el Administrador";

        TransaccionPuntos trans = new TransaccionPuntos(
                guardado.getId(),
                guardado.getTelefono(),
                guardado.getNombre(),
                "AJUSTE_ADMIN",
                deltaReal,
                nuevoSaldo,
                "⚙️ " + motivo,
                null
        );
        transaccionRepository.save(trans);

        guardado.setContrasenaHash(null);
        return guardado;
    }

    public List<TransaccionPuntos> obtenerHistorialPuntos(String clienteId) {
        return transaccionRepository.findByClienteIdOrderByFechaDesc(clienteId);
    }

    public List<TransaccionPuntos> listarTodasTransaccionesAdmin() {
        return transaccionRepository.findAllByOrderByFechaDesc();
    }

    public void eliminarClienteAdmin(String clienteId) {
        Cliente cliente = clienteRepository.findById(clienteId)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado con id: " + clienteId));
        transaccionRepository.deleteByClienteId(clienteId);
        clienteRepository.delete(cliente);
    }

    public Cliente registrarRapidoAdmin(Map<String, String> payload) {
        String nombre = payload.get("nombre");
        String telefono = payload.get("telefono");
        String contrasena = payload.get("contrasena");

        if (nombre == null || nombre.trim().length() < 2) {
            throw new RuntimeException("El nombre del cliente es obligatorio.");
        }
        if (telefono == null || telefono.trim().length() < 7) {
            throw new RuntimeException("El número de teléfono debe tener al menos 7 dígitos.");
        }
        if (contrasena == null || contrasena.trim().length() < 4) {
            throw new RuntimeException("La contraseña debe tener al menos 4 caracteres.");
        }

        String telLimpio = telefono.replaceAll("[^0-9]", "").trim();
        if (clienteRepository.findByTelefono(telLimpio).isPresent()) {
            throw new RuntimeException("Ya existe un cliente registrado con el número " + telLimpio);
        }

        ConfiguracionJuegos config = configJuegosRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> configJuegosRepository.save(new ConfiguracionJuegos()));

        Cliente cliente = new Cliente();
        cliente.setNombre(nombre.trim());
        cliente.setTelefono(telLimpio);
        cliente.setContrasenaHash(passwordEncoder.encode(contrasena.trim()));
        cliente.setDireccionPredeterminada("Venta Presencial / Local");
        cliente.setBarrioPredeterminado("Sede Local");
        cliente.setIndicacionesPredeterminadas("Registrado en punto de venta POS");
        cliente.setFechaRegistro(new Date());
        cliente.setActivo(true);

        int puntosBienvenida = config.getPuntosBienvenidaRegistro();
        cliente.setGranipoints(puntosBienvenida);

        Cliente guardado = clienteRepository.save(cliente);

        if (puntosBienvenida > 0) {
            TransaccionPuntos trans = new TransaccionPuntos(
                    guardado.getId(),
                    guardado.getTelefono(),
                    guardado.getNombre(),
                    "REGALO_BIENVENIDA",
                    puntosBienvenida,
                    puntosBienvenida,
                    "🎉 ¡Bienvenido a GraniFresh! Regalo inicial de bienvenida en GraniPoints (Registro en Caja).",
                    null
            );
            transaccionRepository.save(trans);
        }

        guardado.setContrasenaHash(null);
        return guardado;
    }

    public synchronized Map<String, Object> reclamarPremio(String telefono, String granizadoId) {
        String telLimpio = telefono.replaceAll("[^0-9]", "").trim();
        Cliente cliente = clienteRepository.findByTelefono(telLimpio)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado"));

        Granizado granizado = granizadoRepository.findById(granizadoId)
                .orElseThrow(() -> new RuntimeException("El producto seleccionado no existe."));

        if (!granizado.isActivo() || !granizado.isEsPremio()) {
            throw new RuntimeException("Este producto no está disponible como premio en este momento.");
        }

        if (granizado.getStockDisponible() <= 0) {
            throw new RuntimeException("Lo sentimos, no hay stock disponible de este premio.");
        }

        int puntosRequeridos = granizado.getPuntosCanje() > 0 ? granizado.getPuntosCanje() : 100;
        if (cliente.getGranipoints() < puntosRequeridos) {
            throw new RuntimeException("Puntos insuficientes. Tienes " + cliente.getGranipoints() + " pts y este premio requiere " + puntosRequeridos + " pts.");
        }

        // Descontar puntos de la cuenta del cliente
        cliente.setGranipoints(cliente.getGranipoints() - puntosRequeridos);
        Cliente guardado = clienteRepository.save(cliente);

        // Registrar transacción de puntos negativa
        TransaccionPuntos trans = new TransaccionPuntos(
                guardado.getId(),
                guardado.getTelefono(),
                guardado.getNombre(),
                "CANJE_PREMIO",
                -puntosRequeridos,
                guardado.getGranipoints(),
                "🎁 Premio canjeado: " + granizado.getNombre(),
                null
        );
        transaccionRepository.save(trans);

        return Map.of(
                "exito", true,
                "mensaje", "¡Premio " + granizado.getNombre() + " reclamado con éxito!",
                "saldoPuntos", guardado.getGranipoints(),
                "puntosCanjeados", puntosRequeridos,
                "granizado", granizado
        );
    }
}

