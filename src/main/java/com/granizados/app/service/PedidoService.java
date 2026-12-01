package com.granizados.app.service;

import com.granizados.app.model.Cliente;
import com.granizados.app.model.ConfiguracionJuegos;
import com.granizados.app.model.ConfiguracionNegocio;
import com.granizados.app.model.Granizado;
import com.granizados.app.model.ItemPedido;
import com.granizados.app.model.Pedido;
import com.granizados.app.model.TransaccionPuntos;
import com.granizados.app.repository.ClienteRepository;
import com.granizados.app.repository.ConfiguracionJuegosRepository;
import com.granizados.app.repository.ConfiguracionNegocioRepository;
import com.granizados.app.repository.GranizadoRepository;
import com.granizados.app.repository.PedidoRepository;
import com.granizados.app.repository.TransaccionPuntosRepository;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class PedidoService {

    private final PedidoRepository pedidoRepository;
    private final ConfiguracionNegocioRepository configRepository;
    private final ClienteRepository clienteRepository;
    private final ConfiguracionJuegosRepository configJuegosRepository;
    private final TransaccionPuntosRepository transaccionRepository;
    private final GranizadoRepository granizadoRepository;
    private final SecureRandom random = new SecureRandom();

    public PedidoService(PedidoRepository pedidoRepository,
            ConfiguracionNegocioRepository configRepository,
            ClienteRepository clienteRepository,
            ConfiguracionJuegosRepository configJuegosRepository,
            TransaccionPuntosRepository transaccionRepository,
            GranizadoRepository granizadoRepository) {
        this.pedidoRepository = pedidoRepository;
        this.configRepository = configRepository;
        this.clienteRepository = clienteRepository;
        this.configJuegosRepository = configJuegosRepository;
        this.transaccionRepository = transaccionRepository;
        this.granizadoRepository = granizadoRepository;
    }

    public synchronized Pedido crearPedido(Pedido pedido) {
        // Generar código único no repetido
        String codigo;
        do {
            int num = 10000 + random.nextInt(90000);
            codigo = "GRZ-" + num;
        } while (pedidoRepository.findByCodigoPedido(codigo).isPresent());

        pedido.setCodigoPedido(codigo);
        pedido.setEstado("PENDIENTE_VALIDACION");
        pedido.setFechaCreacion(new Date());
        pedido.setFechaActualizacion(new Date());
        pedido.setTiempoEstimadoMinutos(35);

        // Resolver sesión autenticada y cliente ANTES de tocar inventario o puntos
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        String usuarioAuth = null;
        boolean esAdmin = false;
        boolean sesionValida = false;
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
            usuarioAuth = auth.getName();
            esAdmin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            sesionValida = true;
        }

        Optional<Cliente> clienteOpt = Optional.empty();
        if (pedido.getClienteId() != null && !pedido.getClienteId().isBlank()) {
            clienteOpt = clienteRepository.findById(pedido.getClienteId());
        }
        if (clienteOpt.isEmpty() && pedido.getClienteTelefono() != null && !pedido.getClienteTelefono().isBlank()) {
            String telLimpio = pedido.getClienteTelefono().replaceAll("[^0-9]", "").trim();
            if (!telLimpio.isBlank()) {
                clienteOpt = clienteRepository.findByTelefono(telLimpio);
            }
        }
        if (clienteOpt.isEmpty() && sesionValida && !esAdmin && usuarioAuth != null) {
            clienteOpt = clienteRepository.findByTelefono(usuarioAuth.replaceAll("[^0-9]", "").trim());
        }

        boolean autenticado = false;
        if (sesionValida) {
            if (esAdmin) {
                autenticado = true;
            } else if (clienteOpt.isPresent() && usuarioAuth != null) {
                Cliente cl = clienteOpt.get();
                if (usuarioAuth.equals(cl.getTelefono()) || usuarioAuth.equals(cl.getId())) {
                    autenticado = true;
                }
            }
        }

        // 1. Pre-validar ítems, premios y precios oficiales desde la base de datos
        // (NO se modifica stock ni puntos hasta que todas las validaciones pasen)
        double subtotal = 0.0;
        boolean tienePremiosReclamados = false;
        int totalPuntosPremiosCatalogo = 0;
        java.util.List<String> nombresPremiosCanjeados = new java.util.ArrayList<>();
        java.util.Map<String, Integer> descuentosStock = new java.util.LinkedHashMap<>();

        if (pedido.getItems() != null) {
            for (ItemPedido item : pedido.getItems()) {
                if (item != null) {
                    if (item.isEsPremio()) {
                        // Blindaje estricto: un premio reclamado es SIEMPRE exactamente 1 granizado
                        item.setCantidad(1);
                        tienePremiosReclamados = true;
                        item.setPrecioUnitario(0.0);
                        item.setCostoToppings(0.0);
                        item.setSubtotal(0.0);

                        if (item.getGranizadoId() == null || item.getGranizadoId().isBlank()) {
                            throw new IllegalArgumentException("El premio seleccionado no es válido.");
                        }
                        Granizado g = granizadoRepository.findById(item.getGranizadoId())
                                .orElseThrow(() -> new IllegalArgumentException("El premio seleccionado ya no existe."));
                        if (!g.isActivo() || !g.isEsPremio()) {
                            throw new IllegalArgumentException("El producto \"" + g.getNombre() + "\" no está disponible como premio.");
                        }
                        int stockNecesario = descuentosStock.getOrDefault(g.getId(), 0) + 1;
                        if (g.getStockDisponible() < stockNecesario) {
                            throw new IllegalArgumentException("Lo sentimos, no hay stock disponible para el premio \"" + g.getNombre() + "\".");
                        }

                        int ptsPremio = g.getPuntosCanje() > 0 ? g.getPuntosCanje() : 100;
                        item.setGranizadoNombre(g.getNombre());
                        item.setPuntosCanjeados(ptsPremio);
                        totalPuntosPremiosCatalogo += ptsPremio;
                        nombresPremiosCanjeados.add(g.getNombre());
                        descuentosStock.put(g.getId(), stockNecesario);
                    } else {
                        int cant = Math.max(1, Math.min(item.getCantidad(), 100));
                        item.setCantidad(cant);
                        item.setPuntosCanjeados(0);
                        double precioReal = item.getPrecioUnitario();
                        if (item.getGranizadoId() != null && !item.getGranizadoId().isBlank()) {
                            Optional<Granizado> granOpt = granizadoRepository.findById(item.getGranizadoId());
                            if (granOpt.isPresent()) {
                                Granizado g = granOpt.get();
                                precioReal = g.getPrecioBase();
                                if (g.getPreciosPorTamano() != null && item.getTamano() != null
                                        && g.getPreciosPorTamano().containsKey(item.getTamano())) {
                                    Double pTam = g.getPreciosPorTamano().get(item.getTamano());
                                    if (pTam != null && pTam > 0) {
                                        precioReal = pTam;
                                    }
                                }
                                item.setGranizadoNombre(g.getNombre());
                                descuentosStock.put(g.getId(), descuentosStock.getOrDefault(g.getId(), 0) + cant);
                            }
                        }
                        item.setPrecioUnitario(precioReal);

                        double costoToppings = Math.max(0.0, item.getCostoToppings());
                        item.setCostoToppings(costoToppings);

                        double itemSubtotal = (precioReal + costoToppings) * cant;
                        item.setSubtotal(itemSubtotal);
                        subtotal += itemSubtotal;
                    }
                }
            }
        }

        // Si el pedido incluye premios del catálogo, exigir sesión válida y saldo suficiente ANTES de confirmar
        if (tienePremiosReclamados) {
            if (!autenticado || clienteOpt.isEmpty()) {
                throw new IllegalArgumentException("Debes iniciar sesión en tu cuenta del Club GraniPoints para canjear tu premio.");
            }
            Cliente clPremio = clienteOpt.get();
            if (clPremio.getGranipoints() < totalPuntosPremiosCatalogo) {
                throw new IllegalArgumentException("Puntos insuficientes para canjear tu premio. Tienes "
                        + clPremio.getGranipoints() + " pts y necesitas " + totalPuntosPremiosCatalogo + " pts.");
            }
        }

        // Aplicar descuentos de inventario ahora que todas las validaciones pasaron
        for (java.util.Map.Entry<String, Integer> entry : descuentosStock.entrySet()) {
            granizadoRepository.findById(entry.getKey()).ifPresent(g -> {
                g.setStockDisponible(Math.max(0, g.getStockDisponible() - entry.getValue()));
                granizadoRepository.save(g);
            });
        }

        pedido.setSubtotal(subtotal);

        // Determinar si es recogida en el local o domicilio express
        boolean esRecogida = "RECOGIDA".equalsIgnoreCase(pedido.getTipoEntrega())
                || (pedido.getCostoEnvio() == 0.0
                        && (pedido.getTipoEntrega() == null || !pedido.getTipoEntrega().equalsIgnoreCase("DOMICILIO")))
                || (pedido.getBarrio() != null && pedido.getBarrio().toUpperCase().contains("RECOGIDA"))
                || (pedido.getClienteDireccion() != null
                        && pedido.getClienteDireccion().toUpperCase().contains("RECOGIDA"))
                || (pedido.getIndicaciones() != null && pedido.getIndicaciones().toUpperCase().contains("RECOGIDA"));

        double costoEnvio = 0.0;
        if (esRecogida) {
            pedido.setTipoEntrega("RECOGIDA");
            costoEnvio = 0.0;
        } else {
            pedido.setTipoEntrega("DOMICILIO");
            costoEnvio = 5000.0;
            Optional<ConfiguracionNegocio> configOpt = configRepository.findFirstByOrderByIdAsc();
            if (configOpt.isPresent()) {
                costoEnvio = configOpt.get().getCostoEnvioBase();
            }
        }

        pedido.setCostoEnvio(costoEnvio);

        // Manejo de GraniPoints para clientes registrados
        double descuentoPuntos = 0.0;
        int puntosUsados = Math.max(0, pedido.getPuntosUsados());
        int puntosGanados = 0;

        ConfiguracionJuegos configJuegos = configJuegosRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> configJuegosRepository.save(new ConfiguracionJuegos()));

        // Blindaje contra consumo no autorizado de puntos ajenos en descuentos de checkout
        if (puntosUsados > 0 && !autenticado) {
            puntosUsados = 0;
            descuentoPuntos = 0.0;
            pedido.setTipoCanje(null);
        }

        if (clienteOpt.isPresent()) {
            Cliente cliente = clienteOpt.get();
            pedido.setClienteId(cliente.getId());

            // 0. Descuento atómico de puntos por premios reclamados del catálogo (solo al confirmar el pedido final)
            if (tienePremiosReclamados && totalPuntosPremiosCatalogo > 0) {
                cliente.setGranipoints(cliente.getGranipoints() - totalPuntosPremiosCatalogo);
                TransaccionPuntos transPremio = new TransaccionPuntos(
                        cliente.getId(),
                        cliente.getTelefono(),
                        cliente.getNombre(),
                        "CANJE_PREMIO",
                        -totalPuntosPremiosCatalogo,
                        cliente.getGranipoints(),
                        "🎁 Canje de premio: " + String.join(", ", nombresPremiosCanjeados) + " en pedido " + codigo,
                        codigo);
                transaccionRepository.save(transPremio);
                if (pedido.getTipoCanje() == null || pedido.getTipoCanje().isBlank()) {
                    pedido.setTipoCanje("PREMIO_CATALOGO");
                }
            }

            // 1. Canje adicional de puntos sobre ítems pagos (si subtotal > 0): 1 Granizado Gratis o Descuento en Dinero
            int ptsGranizadoGratis = configJuegos.getPuntosParaGranizadoGratis() > 0
                    ? configJuegos.getPuntosParaGranizadoGratis()
                    : 120;
            boolean esCanjeGranizadoGratis = "GRANIZADO_GRATIS".equalsIgnoreCase(pedido.getTipoCanje())
                    || (configJuegos.isCanjePorGranizadoHabilitado() && puntosUsados == ptsGranizadoGratis
                            && pedido.getDescuentoPuntos() > (puntosUsados * configJuegos.getValorPesosPorPunto()));

            if (subtotal > 0 && puntosUsados > 0 && cliente.getGranipoints() >= puntosUsados) {
                if (esCanjeGranizadoGratis && configJuegos.isCanjePorGranizadoHabilitado()) {
                    // El canje de 1 Granizado Gratis descuenta el 100% del valor de 1 granizado pago
                    double precioPrimerGranizado = subtotal;
                    if (pedido.getItems() != null) {
                        for (ItemPedido itPago : pedido.getItems()) {
                            if (itPago != null && !itPago.isEsPremio() && itPago.getPrecioUnitario() > 0) {
                                precioPrimerGranizado = itPago.getPrecioUnitario();
                                break;
                            }
                        }
                    }
                    descuentoPuntos = Math.min(subtotal, precioPrimerGranizado);
                    cliente.setGranipoints(cliente.getGranipoints() - puntosUsados);

                    TransaccionPuntos transGasto = new TransaccionPuntos(
                            cliente.getId(),
                            cliente.getTelefono(),
                            cliente.getNombre(),
                            "CANJE_GRANIZADO_GRATIS",
                            -puntosUsados,
                            cliente.getGranipoints(),
                            "🥤 Canje de 1 Granizado 100% Gratis por " + puntosUsados + " GraniPoints en pedido "
                                    + codigo,
                            codigo);
                    transaccionRepository.save(transGasto);
                    pedido.setTipoCanje("GRANIZADO_GRATIS");

                } else if (configJuegos.isCanjePuntosHabilitado()) {
                    // Canje tradicional por dinero COP (con límite de porcentaje configurable)
                    double valCalculado = puntosUsados * configJuegos.getValorPesosPorPunto();
                    double maxPorcentaje = configJuegos.getMaximoPorcentajeDescuentoPedido() > 0
                            ? configJuegos.getMaximoPorcentajeDescuentoPedido()
                            : 50;
                    double maxDescuento = subtotal * (maxPorcentaje / 100.0);
                    descuentoPuntos = Math.min(valCalculado, maxDescuento);

                    cliente.setGranipoints(cliente.getGranipoints() - puntosUsados);

                    TransaccionPuntos transGasto = new TransaccionPuntos(
                            cliente.getId(),
                            cliente.getTelefono(),
                            cliente.getNombre(),
                            "CANJE_CHECKOUT",
                            -puntosUsados,
                            cliente.getGranipoints(),
                            "🛒 Canje de " + puntosUsados + " GraniPoints por descuento de $"
                                    + String.format("%.0f", descuentoPuntos) + " en pedido " + codigo,
                            codigo);
                    transaccionRepository.save(transGasto);
                    pedido.setTipoCanje("DESCUENTO_DINERO");
                } else {
                    puntosUsados = 0;
                    descuentoPuntos = 0.0;
                }
            } else {
                puntosUsados = 0;
                descuentoPuntos = 0.0;
            }

            // 2. Acumulación por compra (según decida el admin: por valor o puntos fijos)
            double baseParaPuntos = Math.max(0, subtotal - descuentoPuntos);
            if (configJuegos.isAcumularPuntosPorCompra() && baseParaPuntos > 0) {
                if ("FIJO".equalsIgnoreCase(configJuegos.getModoPuntosCompra())) {
                    puntosGanados = Math.max(0, configJuegos.getPuntosFijosPorCompra());
                } else if (configJuegos.getPesosPorPuntoAcumulado() > 0) {
                    puntosGanados = (int) (baseParaPuntos / configJuegos.getPesosPorPuntoAcumulado());
                }

                if (puntosGanados > 0) {
                    cliente.setGranipoints(cliente.getGranipoints() + puntosGanados);

                    TransaccionPuntos transGanancia = new TransaccionPuntos(
                            cliente.getId(),
                            cliente.getTelefono(),
                            cliente.getNombre(),
                            "COMPRA",
                            puntosGanados,
                            cliente.getGranipoints(),
                            "🥤 +" + puntosGanados + " GraniPoints ganados por tu compra en orden " + codigo,
                            codigo);
                    transaccionRepository.save(transGanancia);
                }
            }

            // 3. Giros extras por compra
            if (configJuegos.isOtorgarGirosPorCompra() && baseParaPuntos > 0) {
                cliente.setGirosExtrasDisponibles(cliente.getGirosExtrasDisponibles() + 1);
                cliente.setRaspasExtrasDisponibles(cliente.getRaspasExtrasDisponibles() + 1);
            }

            clienteRepository.save(cliente);
        } else {
            puntosUsados = 0;
            descuentoPuntos = 0.0;
        }

        int totalPuntosConsumidos = puntosUsados + totalPuntosPremiosCatalogo;
        pedido.setPuntosUsados(totalPuntosConsumidos);
        pedido.setDescuentoPuntos(descuentoPuntos);
        pedido.setPuntosGanados(puntosGanados);

        double totalFinal = Math.max(0, (subtotal - descuentoPuntos) + costoEnvio);
        pedido.setTotal(totalFinal);

        // Si el total final es 0 COP por canje de puntos o por ser premio reclamado, el método de pago oficial es
        // GRANIPOINTS
        if (totalFinal == 0 && (totalPuntosConsumidos > 0 || tienePremiosReclamados)) {
            pedido.setMetodoPago("GRANIPOINTS");
        }

        return pedidoRepository.save(pedido);
    }

    public Pedido crearVentaPos(Pedido pedido) {
        String codigo;
        do {
            int num = 10000 + random.nextInt(90000);
            codigo = "GRZ-POS-" + num;
        } while (pedidoRepository.findByCodigoPedido(codigo).isPresent());

        pedido.setCodigoPedido(codigo);
        pedido.setEstado("ENTREGADO");
        pedido.setTipoEntrega("PRESENCIAL");
        pedido.setBarrio("Venta Presencial");
        pedido.setClienteDireccion("Venta Mostrador Local");
        pedido.setCostoEnvio(0.0);
        pedido.setFechaCreacion(new Date());
        pedido.setFechaActualizacion(new Date());
        pedido.setTiempoEstimadoMinutos(0);

        if (pedido.getClienteNombre() == null || pedido.getClienteNombre().isBlank()) {
            pedido.setClienteNombre("Cliente Mostrador");
        }
        if (pedido.getMetodoPago() == null || pedido.getMetodoPago().isBlank()) {
            pedido.setMetodoPago("VENTA_LOCAL");
        }

        double subtotal = 0.0;
        if (pedido.getItems() != null) {
            for (ItemPedido item : pedido.getItems()) {
                if (item != null) {
                    int cant = Math.max(1, Math.min(item.getCantidad(), 100));
                    item.setCantidad(cant);
                    double precioReal = item.getPrecioUnitario();

                    if (item.getGranizadoId() != null && !item.getGranizadoId().isBlank()) {
                        Optional<Granizado> granOpt = granizadoRepository.findById(item.getGranizadoId());
                        if (granOpt.isPresent()) {
                            Granizado g = granOpt.get();
                            item.setGranizadoNombre(g.getNombre());
                            precioReal = g.getPrecioBase();
                            if (g.getPreciosPorTamano() != null && item.getTamano() != null
                                    && g.getPreciosPorTamano().containsKey(item.getTamano())) {
                                Double pTam = g.getPreciosPorTamano().get(item.getTamano());
                                if (pTam != null && pTam > 0) {
                                    precioReal = pTam;
                                }
                            }
                            // Descontar inventario real
                            g.setStockDisponible(Math.max(0, g.getStockDisponible() - cant));
                            granizadoRepository.save(g);
                        }
                    }
                    item.setPrecioUnitario(precioReal);
                    item.setCostoToppings(0.0);
                    double itemSub = precioReal * cant;
                    item.setSubtotal(itemSub);
                    subtotal += itemSub;
                }
            }
        }
        pedido.setSubtotal(subtotal);
        pedido.setTotal(subtotal);

        // Fidelización GraniPoints (opcional si proporcionó teléfono)
        int puntosGanados = 0;
        if (pedido.getClienteTelefono() != null && !pedido.getClienteTelefono().isBlank()) {
            String telLimpio = pedido.getClienteTelefono().replaceAll("[^0-9]", "").trim();
            if (!telLimpio.isBlank()) {
                Optional<Cliente> clienteOpt = clienteRepository.findByTelefono(telLimpio);
                if (clienteOpt.isPresent()) {
                    Cliente cliente = clienteOpt.get();
                    pedido.setClienteId(cliente.getId());
                    if ("Cliente Mostrador".equals(pedido.getClienteNombre()) && cliente.getNombre() != null) {
                        pedido.setClienteNombre(cliente.getNombre());
                    }

                    ConfiguracionJuegos configJuegos = configJuegosRepository.findFirstByOrderByIdAsc()
                            .orElseGet(() -> configJuegosRepository.save(new ConfiguracionJuegos()));

                    if (pedido.getPuntosGanados() > 0) {
                        puntosGanados = pedido.getPuntosGanados();
                    } else if (configJuegos.isAcumularPuntosPorCompra() && subtotal > 0) {
                        if ("FIJO".equalsIgnoreCase(configJuegos.getModoPuntosCompra())) {
                            puntosGanados = Math.max(0, configJuegos.getPuntosFijosPorCompra());
                        } else if (configJuegos.getPesosPorPuntoAcumulado() > 0) {
                            puntosGanados = (int) (subtotal / configJuegos.getPesosPorPuntoAcumulado());
                        }
                    }

                    if (puntosGanados > 0) {
                        cliente.setGranipoints(cliente.getGranipoints() + puntosGanados);
                        TransaccionPuntos trans = new TransaccionPuntos(
                                cliente.getId(),
                                cliente.getTelefono(),
                                cliente.getNombre(),
                                "COMPRA_LOCAL",
                                puntosGanados,
                                cliente.getGranipoints(),
                                "🏪 +" + puntosGanados + " GraniPoints por tu compra en el local (" + codigo + ")",
                                codigo);
                        transaccionRepository.save(trans);
                    }

                    if (configJuegos.isOtorgarGirosPorCompra() && subtotal > 0) {
                        cliente.setGirosExtrasDisponibles(cliente.getGirosExtrasDisponibles() + 1);
                        cliente.setRaspasExtrasDisponibles(cliente.getRaspasExtrasDisponibles() + 1);
                    }
                    clienteRepository.save(cliente);
                }
            }
        }
        pedido.setPuntosGanados(puntosGanados);
        return pedidoRepository.save(pedido);
    }

    public Optional<Pedido> buscarPorCodigo(String codigoPedido) {
        if (codigoPedido == null)
            return Optional.empty();
        return pedidoRepository.findByCodigoPedido(codigoPedido.trim().toUpperCase());
    }

    public List<Pedido> listarTodos() {
        return pedidoRepository.findAllByOrderByFechaCreacionDesc();
    }

    public List<Pedido> listarPorEstado(String estado) {
        return pedidoRepository.findByEstadoOrderByFechaCreacionDesc(estado);
    }

    public Optional<Pedido> actualizarEstado(String id, String nuevoEstado, String notasAdmin) {
        return pedidoRepository.findById(id).map(pedido -> {
            pedido.setEstado(nuevoEstado);
            pedido.setFechaActualizacion(new Date());
            if (notasAdmin != null && !notasAdmin.isBlank()) {
                pedido.setNotasAdmin(notasAdmin);
            }
            return pedidoRepository.save(pedido);
        });
    }

    public boolean eliminarPedido(String id) {
        if (id == null) return false;
        return pedidoRepository.findById(id).map(pedido -> {
            // Si el pedido no estaba CANCELADO, restaurar el inventario de los granizados
            if (!"CANCELADO".equalsIgnoreCase(pedido.getEstado()) && pedido.getItems() != null) {
                for (ItemPedido item : pedido.getItems()) {
                    if (item != null && item.getGranizadoId() != null && !item.getGranizadoId().isBlank()) {
                        granizadoRepository.findById(item.getGranizadoId()).ifPresent(g -> {
                            g.setStockDisponible(g.getStockDisponible() + Math.max(1, item.getCantidad()));
                            granizadoRepository.save(g);
                        });
                    }
                }
            }
            pedidoRepository.delete(pedido);
            return true;
        }).orElse(false);
    }
}
