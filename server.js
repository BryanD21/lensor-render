const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configuración de multer para subida de archivos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadsDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'), false);
    }
  }
});

// Base de datos en memoria (en producción usarías una base de datos real)
let orders = [];
let nextId = 1;

// Servir el frontend
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LENSOR - Sistema de Gestión de Órdenes</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #3b82f6;
            --primary-dark: #2563eb;
            --secondary: #64748b;
            --success: #10b981;
            --danger: #ef4444;
            --warning: #f59e0b;
            --info: #06b6d4;
            --light: #f8fafc;
            --dark: #1e293b;
            --background: #f1f5f9;
            --card-bg: #ffffff;
            --text-primary: #1e293b;
            --text-secondary: #64748b;
            --border: #e2e8f0;
            --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
            --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
            --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
            --radius: 12px;
            --transition: all 0.3s ease;
        }

        .dark-mode {
            --background: #0f172a;
            --card-bg: #1e293b;
            --text-primary: #f1f5f9;
            --text-secondary: #94a3b8;
            --border: #334155;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', sans-serif;
            line-height: 1.6;
            color: var(--text-primary);
            background-color: var(--background);
            transition: var(--transition);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }

        .container {
            width: 100%;
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 1rem;
        }

        /* Header */
        header {
            background: linear-gradient(135deg, var(--primary), var(--primary-dark));
            color: white;
            padding: 1rem 0;
            box-shadow: var(--shadow);
            position: sticky;
            top: 0;
            z-index: 100;
        }

        .header-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 1rem;
        }

        .logo {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            animation: fadeIn 0.8s ease;
        }

        .logo i {
            font-size: 2rem;
            background: rgba(255, 255, 255, 0.2);
            padding: 0.5rem;
            border-radius: 10px;
            backdrop-filter: blur(10px);
        }

        .logo h1 {
            font-size: 1.75rem;
            font-weight: 700;
            letter-spacing: 1px;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        nav ul {
            display: flex;
            list-style: none;
            gap: 1.5rem;
        }

        nav a {
            color: white;
            text-decoration: none;
            padding: 0.5rem 1rem;
            border-radius: 8px;
            transition: var(--transition);
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-weight: 500;
        }

        nav a:hover, nav a.active {
            background-color: rgba(255, 255, 255, 0.15);
            transform: translateY(-2px);
        }

        .theme-toggle {
            background: rgba(255, 255, 255, 0.2);
            border: none;
            color: white;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: var(--transition);
            backdrop-filter: blur(10px);
        }

        .theme-toggle:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: rotate(15deg);
        }

        /* Main content */
        .main-content {
            padding: 2rem 0;
            flex: 1;
        }

        .page-title {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin-bottom: 2rem;
            animation: slideIn 0.6s ease;
        }

        .page-title i {
            font-size: 2rem;
            color: var(--primary);
            background: rgba(59, 130, 246, 0.1);
            padding: 0.75rem;
            border-radius: 12px;
        }

        .page-title h2 {
            font-size: 1.75rem;
            font-weight: 600;
            color: var(--text-primary);
        }

        /* Tabs */
        .tabs {
            display: flex;
            border-bottom: 2px solid var(--border);
            margin-bottom: 2rem;
            overflow-x: auto;
            scrollbar-width: none;
        }

        .tabs::-webkit-scrollbar {
            display: none;
        }

        .tab {
            padding: 1rem 1.5rem;
            cursor: pointer;
            border-bottom: 3px solid transparent;
            transition: var(--transition);
            font-weight: 500;
            white-space: nowrap;
            color: var(--text-secondary);
        }

        .tab.active {
            color: var(--primary);
            border-bottom-color: var(--primary);
        }

        .tab:hover:not(.active) {
            color: var(--primary-dark);
            border-bottom-color: var(--primary-dark);
        }

        .tab-content {
            display: none;
            animation: fadeIn 0.5s ease;
        }

        .tab-content.active {
            display: block;
        }

        /* Cards */
        .card {
            background: var(--card-bg);
            border-radius: var(--radius);
            box-shadow: var(--shadow);
            margin-bottom: 2rem;
            overflow: hidden;
            transition: var(--transition);
            border: 1px solid var(--border);
        }

        .card:hover {
            box-shadow: var(--shadow-lg);
            transform: translateY(-5px);
        }

        .card-header {
            padding: 1.5rem;
            border-bottom: 1px solid var(--border);
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 1rem;
            background: rgba(59, 130, 246, 0.03);
        }

        .card-title {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            font-size: 1.25rem;
            color: var(--text-primary);
            font-weight: 600;
        }

        /* Filtros */
        .filters {
            display: flex;
            gap: 1rem;
            margin-bottom: 1.5rem;
            padding: 0 1.5rem;
            flex-wrap: wrap;
        }

        .filter-group {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }

        .filter-group label {
            font-weight: 500;
            color: var(--text-primary);
            font-size: 0.875rem;
        }

        .filter-select {
            padding: 0.5rem;
            border: 1px solid var(--border);
            border-radius: 6px;
            background: var(--card-bg);
            color: var(--text-primary);
            cursor: pointer;
        }

        /* Forms */
        .form-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 1.25rem;
            margin-bottom: 1.5rem;
            padding: 0 1.5rem;
        }

        .form-group {
            margin-bottom: 1.25rem;
        }

        .form-group label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 500;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .form-control {
            width: 100%;
            padding: 0.875rem;
            border: 1px solid var(--border);
            border-radius: 8px;
            font-size: 1rem;
            transition: var(--transition);
            background: var(--card-bg);
            color: var(--text-primary);
        }

        .form-control:focus {
            border-color: var(--primary);
            outline: none;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
        }

        textarea.form-control {
            min-height: 120px;
            resize: vertical;
        }

        /* Upload area */
        .upload-area {
            border: 2px dashed var(--border);
            border-radius: var(--radius);
            padding: 2.5rem 2rem;
            text-align: center;
            cursor: pointer;
            transition: var(--transition);
            margin: 0 1.5rem 1.5rem;
            background: rgba(59, 130, 246, 0.05);
        }

        .upload-area:hover, .upload-area.dragover {
            border-color: var(--primary);
            background: rgba(59, 130, 246, 0.1);
            transform: scale(1.01);
        }

        .upload-area i {
            color: var(--primary);
            margin-bottom: 1rem;
            font-size: 2.5rem;
        }

        .file-name {
            margin: 1rem 0 0;
            font-weight: 500;
            color: var(--text-primary);
            padding: 0.75rem;
            background: var(--background);
            border-radius: 8px;
            border: 1px solid var(--border);
        }

        /* Checkbox */
        .checkbox-container {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin: 0 1.5rem 1.25rem;
            padding: 0.75rem;
            background: var(--background);
            border-radius: 8px;
            border: 1px solid var(--border);
        }

        .checkbox-container input[type="checkbox"] {
            width: 20px;
            height: 20px;
            margin: 0;
            accent-color: var(--primary);
        }

        .checkbox-container label {
            margin: 0;
            font-weight: 500;
            cursor: pointer;
            color: var(--text-primary);
        }

        /* Purchase order section */
        .purchase-order-section {
            border: 1px solid var(--border);
            border-radius: var(--radius);
            padding: 1.5rem;
            margin: 0 1.5rem 1.5rem;
            background: var(--background);
            animation: slideIn 0.4s ease;
        }

        .purchase-order-section h4 {
            margin-bottom: 1rem;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        /* Buttons */
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.875rem 1.5rem;
            border: none;
            border-radius: 8px;
            font-size: 0.875rem;
            font-weight: 500;
            cursor: pointer;
            transition: var(--transition);
            text-decoration: none;
            justify-content: center;
        }

        .btn-primary {
            background-color: var(--primary);
            color: white;
        }

        .btn-primary:hover {
            background-color: var(--primary-dark);
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-secondary {
            background-color: var(--secondary);
            color: white;
        }

        .btn-secondary:hover {
            background-color: #475569;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-success {
            background-color: var(--success);
            color: white;
        }

        .btn-success:hover {
            background-color: #059669;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-danger {
            background-color: var(--danger);
            color: white;
        }

        .btn-danger:hover {
            background-color: #dc2626;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-info {
            background-color: var(--info);
            color: white;
        }

        .btn-info:hover {
            background-color: #0891b2;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-warning {
            background-color: var(--warning);
            color: white;
        }

        .btn-warning:hover {
            background-color: #d97706;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-outline-primary {
            background-color: transparent;
            border: 1px solid var(--primary);
            color: var(--primary);
        }

        .btn-outline-primary:hover {
            background-color: var(--primary);
            color: white;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-outline-secondary {
            background-color: transparent;
            border: 1px solid var(--secondary);
            color: var(--secondary);
        }

        .btn-outline-secondary:hover {
            background-color: var(--secondary);
            color: white;
            transform: translateY(-2px);
            box-shadow: var(--shadow);
        }

        .btn-sm {
            padding: 0.5rem 1rem;
            font-size: 0.75rem;
        }

        /* Form actions */
        .form-actions {
            display: flex;
            gap: 1rem;
            justify-content: flex-end;
            margin: 1.5rem;
            padding-top: 1rem;
            border-top: 1px solid var(--border);
        }

        /* Search */
        .search-input {
            max-width: 300px;
            padding: 0.75rem;
            border: 1px solid var(--border);
            border-radius: 8px;
            background: var(--card-bg);
            color: var(--text-primary);
            margin: 0 0.5rem;
        }

        .search-input:focus {
            border-color: var(--primary);
            outline: none;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
        }

        /* Status info */
        .status-info {
            padding: 1rem 1.5rem;
            background-color: var(--background);
            border-bottom: 1px solid var(--border);
            display: flex;
            align-items: center;
            gap: 0.5rem;
            color: var(--text-secondary);
        }

        /* Tables */
        .table-responsive {
            overflow-x: auto;
            border-radius: 0 0 var(--radius) var(--radius);
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th, td {
            padding: 1rem;
            text-align: left;
            border-bottom: 1px solid var(--border);
        }

        th {
            background-color: var(--background);
            font-weight: 600;
            color: var(--text-primary);
            position: sticky;
            top: 0;
        }

        tr {
            transition: var(--transition);
        }

        tr:hover {
            background-color: rgba(59, 130, 246, 0.05);
        }

        .priority-high {
            border-left: 4px solid var(--danger);
        }

        .priority-medium {
            border-left: 4px solid var(--warning);
        }

        .priority-low {
            border-left: 4px solid var(--success);
        }

        .overdue-row {
            background-color: rgba(239, 68, 68, 0.05);
            border-left: 4px solid var(--danger);
        }

        .pending-row {
            background-color: rgba(245, 158, 11, 0.05);
        }

        .completed-row {
            background-color: rgba(16, 185, 129, 0.05);
        }

        .quality-control-row {
            background-color: rgba(6, 182, 212, 0.05);
            border-left: 4px solid var(--info);
        }

        .badge {
            display: inline-block;
            padding: 0.35em 0.65em;
            font-size: 0.75em;
            font-weight: 700;
            line-height: 1;
            text-align: center;
            white-space: nowrap;
            vertical-align: baseline;
            border-radius: 0.375rem;
        }

        .badge-warning {
            color: #92400e;
            background-color: #fef3c7;
        }

        .badge-success {
            color: #065f46;
            background-color: #d1fae5;
        }

        .badge-danger {
            color: #991b1b;
            background-color: #fee2e2;
        }

        .badge-overdue {
            color: #7f1d1d;
            background-color: #fecaca;
        }

        .badge-info {
            color: #0e4f6d;
            background-color: #cffafe;
        }

        .loading-cell, .no-orders {
            text-align: center;
            padding: 2.5rem;
            color: var(--text-secondary);
            font-style: italic;
        }

        /* Alerts */
        .alert {
            padding: 1rem 1.25rem;
            margin: 0 1.5rem 1rem;
            border: 1px solid transparent;
            border-radius: 8px;
            animation: slideIn 0.5s ease;
        }

        .alert-info {
            color: #055160;
            background-color: #cff4fc;
            border-color: #b6effb;
        }

        .alert-success {
            color: #0f5132;
            background-color: #d1e7dd;
            border-color: #badbcc;
        }

        .alert-danger {
            color: #842029;
            background-color: #f8d7da;
            border-color: #f5c2c7;
        }

        /* Modal */
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            overflow: auto;
            background-color: rgba(0, 0, 0, 0.5);
            animation: fadeIn 0.3s ease;
        }

        .modal-content {
            background-color: var(--card-bg);
            margin: 5% auto;
            padding: 0;
            border-radius: var(--radius);
            width: 90%;
            max-width: 500px;
            box-shadow: var(--shadow-lg);
            animation: slideIn 0.4s ease;
            border: 1px solid var(--border);
        }

        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        @keyframes slideIn {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }

        .modal-header {
            padding: 1.25rem 1.5rem;
            border-bottom: 1px solid var(--border);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: rgba(59, 130, 246, 0.05);
            border-radius: var(--radius) var(--radius) 0 0;
        }

        .modal-header h3 {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            margin: 0;
            color: var(--text-primary);
            font-weight: 600;
        }

        .close {
            color: var(--text-secondary);
            font-size: 28px;
            font-weight: bold;
            cursor: pointer;
            transition: var(--transition);
        }

        .close:hover {
            color: var(--danger);
            transform: rotate(90deg);
        }

        .modal-body {
            padding: 1.5rem;
        }

        .modal-body h4 {
            margin-bottom: 1rem;
            color: var(--text-primary);
        }

        .purchase-order-content {
            white-space: pre-wrap;
            background-color: var(--background);
            padding: 1.25rem;
            border-radius: 8px;
            border: 1px solid var(--border);
            max-height: 400px;
            overflow-y: auto;
            color: var(--text-primary);
        }

        .modal-footer {
            padding: 1rem 1.5rem;
            border-top: 1px solid var(--border);
            text-align: right;
            background: rgba(59, 130, 246, 0.03);
            border-radius: 0 0 var(--radius) var(--radius);
        }

        /* Footer */
        footer {
            background-color: var(--dark);
            color: white;
            padding: 1.5rem 0;
            margin-top: auto;
        }

        .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 1rem;
        }

        .footer-links {
            display: flex;
            gap: 1.5rem;
        }

        .footer-links a {
            color: white;
            text-decoration: none;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            transition: var(--transition);
        }

        .footer-links a:hover {
            color: var(--primary);
            transform: translateY(-2px);
        }

        /* Responsive */
        @media (max-width: 768px) {
            .header-content {
                flex-direction: column;
                align-items: flex-start;
                gap: 1rem;
            }
            
            nav ul {
                flex-wrap: wrap;
                gap: 0.75rem;
            }
            
            .form-grid {
                grid-template-columns: 1fr;
            }
            
            .form-actions {
                flex-direction: column;
            }
            
            .card-header {
                flex-direction: column;
                align-items: flex-start;
            }
            
            .filters {
                flex-direction: column;
            }
            
            .footer-content {
                flex-direction: column;
                text-align: center;
            }
            
            .footer-links {
                justify-content: center;
            }
            
            .modal-content {
                width: 95%;
                margin: 10% auto;
            }
            
            .tabs {
                flex-wrap: nowrap;
                overflow-x: auto;
            }
            
            .tab {
                padding: 0.75rem 1rem;
            }
        }

        @media (max-width: 480px) {
            .logo h1 {
                font-size: 1.5rem;
            }
            
            .page-title h2 {
                font-size: 1.5rem;
            }
            
            .page-title i {
                font-size: 1.5rem;
                padding: 0.5rem;
            }
            
            .btn {
                padding: 0.75rem 1rem;
            }
            
            .upload-area {
                padding: 1.5rem 1rem;
            }
        }

        /* Toast notification */
        .toast {
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: var(--card-bg);
            color: var(--text-primary);
            border-radius: 8px;
            box-shadow: var(--shadow-lg);
            display: flex;
            align-items: center;
            gap: 0.75rem;
            z-index: 1000;
            animation: slideIn 0.5s ease;
            border-left: 4px solid var(--success);
        }

        .toast.error {
            border-left-color: var(--danger);
        }

        .toast i {
            font-size: 1.25rem;
        }

        /* Loading spinner */
        .spinner {
            width: 24px;
            height: 24px;
            border: 3px solid rgba(59, 130, 246, 0.3);
            border-radius: 50%;
            border-top-color: var(--primary);
            animation: spin 1s linear infinite;
            display: inline-block;
        }

        @keyframes spin {
            to { transform: rotate(360deg); }
        }

        /* Month separators */
        .month-separator {
            background-color: var(--primary);
            color: white;
            padding: 0.75rem 1rem;
            font-weight: 600;
            position: sticky;
            top: 48px; /* Height of table header */
            z-index: 5;
        }

        .month-separator i {
            margin-right: 0.5rem;
        }
    </style>
</head>
<body>
    <header>
        <div class="container">
            <div class="header-content">
                <div class="logo">
                    <i class="fas fa-file-invoice"></i>
                    <h1>LENSOR</h1>
                </div>
                <nav>
                    <ul>
                        <li><a href="#" class="nav-link active" data-tab="subir-orden"><i class="fas fa-upload"></i> Subir Orden</a></li>
                        <li><a href="#" class="nav-link" data-tab="pendientes"><i class="fas fa-clock"></i> Pendientes</a></li>
                        <li><a href="#" class="nav-link" data-tab="control-calidad"><i class="fas fa-clipboard-check"></i> Control Calidad</a></li>
                        <li><a href="#" class="nav-link" data-tab="todas"><i class="fas fa-list"></i> Todas</a></li>
                    </ul>
                </nav>
                <button class="theme-toggle" id="themeToggle">
                    <i class="fas fa-moon"></i>
                </button>
            </div>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <div class="page-title">
                <i class="fas fa-tasks"></i>
                <h2>Gestión de Órdenes de Trabajo</h2>
            </div>

            <div class="tabs">
                <div class="tab active" data-tab="subir-orden">Subir Orden</div>
                <div class="tab" data-tab="pendientes">Órdenes Pendientes</div>
                <div class="tab" data-tab="control-calidad">Control de Calidad</div>
                <div class="tab" data-tab="todas">Todas las Órdenes</div>
            </div>

            <!-- Subir Orden -->
            <div id="subir-orden" class="tab-content active">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title"><i class="fas fa-upload"></i> Subir Nueva Orden de Trabajo</h3>
                    </div>
                    <form id="uploadForm" enctype="multipart/form-data">
                        <div class="upload-area" id="uploadArea">
                            <p><i class="fas fa-cloud-upload-alt fa-2x"></i></p>
                            <p>Haga clic aquí o arrastre un archivo PDF para subirlo</p>
                            <input type="file" id="pdfFile" name="pdfFile" accept=".pdf" style="display: none;">
                            <div class="file-name" id="fileName"></div>
                        </div>
                        
                        <div class="form-grid">
                            <div class="form-group">
                                <label for="orderName"><i class="fas fa-file-signature"></i> Nombre de la Orden</label>
                                <input type="text" id="orderName" name="orderName" class="form-control" placeholder="Nombre de la orden" required>
                            </div>
                            <div class="form-group">
                                <label for="orderDate"><i class="far fa-calendar-alt"></i> Fecha de Entrega de la Orden</label>
                                <input type="date" id="orderDate" name="orderDate" class="form-control" required>
                                <small>La fecha determina la prioridad de las órdenes pendientes</small>
                            </div>
                            <div class="form-group">
                                <label for="orderPriority"><i class="fas fa-exclamation-circle"></i> Prioridad</label>
                                <select id="orderPriority" name="orderPriority" class="form-control">
                                    <option value="alta">Alta</option>
                                    <option value="media" selected>Media</option>
                                    <option value="baja">Baja</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- Checkbox para orden de compra -->
                        <div class="form-group">
                            <div class="checkbox-container">
                                <input type="checkbox" id="hasPurchaseOrder" name="hasPurchaseOrder">
                                <label for="hasPurchaseOrder"><i class="fas fa-shopping-cart"></i> Posee orden de compra</label>
                            </div>
                        </div>
                        
                        <!-- Sección para orden de compra (inicialmente oculta) -->
                        <div id="purchaseOrderSection" class="purchase-order-section" style="display: none;">
                            <h4><i class="fas fa-file-invoice-dollar"></i> Orden de Compra</h4>
                            <div class="form-group">
                                <label for="purchaseOrderContent">Contenido de la orden de compra:</label>
                                <textarea id="purchaseOrderContent" name="purchaseOrderContent" class="form-control" rows="6" placeholder="Escribe aquí el contenido completo de la orden de compra..."></textarea>
                            </div>
                        </div>
                        
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Guardar Orden</button>
                            <button type="reset" class="btn btn-danger"><i class="fas fa-times"></i> Cancelar</button>
                        </div>
                    </form>
                    <div id="uploadMessage"></div>
                </div>
            </div>

            <!-- Órdenes Pendientes -->
            <div id="pendientes" class="tab-content">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title"><i class="fas fa-clock"></i> Órdenes de Trabajo Pendientes</h3>
                        <div>
                            <input type="text" id="buscarPendientes" class="form-control search-input" placeholder="Buscar...">
                        </div>
                    </div>
                    <div class="filters">
                        <div class="filter-group">
                            <label for="filterPriority">Filtrar por prioridad:</label>
                            <select id="filterPriority" class="filter-select">
                                <option value="todas">Todas las prioridades</option>
                                <option value="alta">Alta</option>
                                <option value="media">Media</option>
                                <option value="baja">Baja</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <label for="sortPendientes">Ordenar por:</label>
                            <select id="sortPendientes" class="filter-select">
                                <option value="fecha-asc">Fecha (próximas primero)</option>
                                <option value="fecha-desc">Fecha (lejanas primero)</option>
                                <option value="prioridad">Prioridad</option>
                            </select>
                        </div>
                    </div>
                    <div class="status-info" id="statusPendientes">
                        <i class="fas fa-info-circle"></i> Conectando al servidor...
                    </div>
                    <div class="table-responsive">
                        <table id="tablaPendientes">
                            <thead>
                                <tr>
                                    <th>Prioridad</th>
                                    <th>Nombre</th>
                                    <th>Fecha de Entrega</th>
                                    <th>Fecha de Subida</th>
                                    <th>Estado</th>
                                    <th>Archivo</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="pendingOrders">
                                <tr>
                                    <td colspan="7" class="loading-cell">Cargando órdenes pendientes...</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Control de Calidad -->
            <div id="control-calidad" class="tab-content">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title"><i class="fas fa-clipboard-check"></i> Control de Calidad</h3>
                        <div>
                            <input type="text" id="buscarCalidad" class="form-control search-input" placeholder="Buscar...">
                        </div>
                    </div>
                    <div class="filters">
                        <div class="filter-group">
                            <label for="filterMonthCalidad">Filtrar por mes:</label>
                            <select id="filterMonthCalidad" class="filter-select">
                                <option value="todos">Todos los meses</option>
                                <option value="1">Enero</option>
                                <option value="2">Febrero</option>
                                <option value="3">Marzo</option>
                                <option value="4">Abril</option>
                                <option value="5">Mayo</option>
                                <option value="6">Junio</option>
                                <option value="7">Julio</option>
                                <option value="8">Agosto</option>
                                <option value="9">Septiembre</option>
                                <option value="10">Octubre</option>
                                <option value="11">Noviembre</option>
                                <option value="12">Diciembre</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <label for="filterYearCalidad">Filtrar por año:</label>
                            <select id="filterYearCalidad" class="filter-select">
                                <option value="todos">Todos los años</option>
                                <!-- Los años se llenarán dinámicamente con JavaScript -->
                            </select>
                        </div>
                        <div class="filter-group">
                            <label for="sortCalidad">Ordenar por:</label>
                            <select id="sortCalidad" class="filter-select">
                                <option value="fecha-completado-desc">Fecha completado (más recientes primero)</option>
                                <option value="fecha-completado-asc">Fecha completado (más antiguas primero)</option>
                                <option value="nombre">Nombre</option>
                            </select>
                        </div>
                    </div>
                    <div class="status-info" id="statusCalidad">
                        <i class="fas fa-info-circle"></i> Conectando al servidor...
                    </div>
                    <div class="table-responsive">
                        <table id="tablaCalidad">
                            <thead>
                                <tr>
                                    <th>Nombre</th>
                                    <th>Fecha de Entrega</th>
                                    <th>Fecha Completado</th>
                                    <th>Fecha Ingreso Calidad</th>
                                    <th>Archivo</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="qualityControlOrders">
                                <tr>
                                    <td colspan="6" class="loading-cell">Cargando órdenes en control de calidad...</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Todas las Órdenes -->
            <div id="todas" class="tab-content">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title"><i class="fas fa-list"></i> Todas las Órdenes de Trabajo</h3>
                        <div>
                            <input type="text" id="buscarTodas" class="form-control search-input" placeholder="Buscar...">
                        </div>
                    </div>
                    <div class="filters">
                        <div class="filter-group">
                            <label for="filterMonth">Filtrar por mes:</label>
                            <select id="filterMonth" class="filter-select">
                                <option value="todos">Todos los meses</option>
                                <option value="1">Enero</option>
                                <option value="2">Febrero</option>
                                <option value="3">Marzo</option>
                                <option value="4">Abril</option>
                                <option value="5">Mayo</option>
                                <option value="6">Junio</option>
                                <option value="7">Julio</option>
                                <option value="8">Agosto</option>
                                <option value="9">Septiembre</option>
                                <option value="10">Octubre</option>
                                <option value="11">Noviembre</option>
                                <option value="12">Diciembre</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <label for="filterYear">Filtrar por año:</label>
                            <select id="filterYear" class="filter-select">
                                <option value="todos">Todos los años</option>
                                <!-- Los años se llenarán dinámicamente con JavaScript -->
                            </select>
                        </div>
                        <div class="filter-group">
                            <label for="sortTodas">Ordenar por:</label>
                            <select id="sortTodas" class="filter-select">
                                <option value="fecha-desc">Fecha (más recientes primero)</option>
                                <option value="fecha-asc">Fecha (más antiguas primero)</option>
                                <option value="nombre">Nombre</option>
                            </select>
                        </div>
                    </div>
                    <div class="status-info" id="statusTodas">
                        <i class="fas fa-info-circle"></i> Conectando al servidor...
                    </div>
                    <div class="table-responsive">
                        <table id="tablaTodas">
                            <thead>
                                <tr>
                                    <th>Nombre</th>
                                    <th>Fecha de Entrega</th>
                                    <th>Fecha de Subida</th>
                                    <th>Estado</th>
                                    <th>Archivo</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="allOrders">
                                <tr>
                                    <td colspan="6" class="loading-cell">Cargando todas las órdenes...</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <!-- Modal para ver órdenes de compra -->
    <div id="purchaseOrderModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-shopping-cart"></i> Orden de Compra</h3>
                <span class="close">&times;</span>
            </div>
            <div class="modal-body">
                <h4 id="modalOrderName"></h4>
                <div class="purchase-order-content" id="purchaseOrderContentDisplay"></div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="closeModal">Cerrar</button>
            </div>
        </div>
    </div>

    <!-- Modal para aplazar orden -->
    <div id="postponeModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-calendar-plus"></i> Aplazar Orden</h3>
                <span class="close">&times;</span>
            </div>
            <div class="modal-body">
                <h4 id="postponeOrderName"></h4>
                <div class="form-group">
                    <label for="newDeliveryDate"><i class="far fa-calendar-alt"></i> Nueva Fecha de Entrega:</label>
                    <input type="date" id="newDeliveryDate" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="postponeReason"><i class="fas fa-comment"></i> Motivo del aplazamiento:</label>
                    <textarea id="postponeReason" class="form-control" rows="3" placeholder="Ingrese el motivo del aplazamiento..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="cancelPostpone">Cancelar</button>
                <button type="button" class="btn btn-warning" id="confirmPostpone">Aplazar Orden</button>
            </div>
        </div>
    </div>

    <footer>
        <div class="container">
            <div class="footer-content">
                <p>&copy; 2023 LENSOR - Sistema de Gestión de Órdenes de Trabajo</p>
                <div class="footer-links">
                    <a href="#"><i class="fas fa-info-circle"></i> Acerca de</a>
                    <a href="#"><i class="fas fa-question-circle"></i> Ayuda</a>
                </div>
            </div>
        </div>
    </footer>

    <script>
        // Configuración del backend - URL base de Render
        const API_BASE_URL = window.location.origin;

        // Variables globales
        let allOrders = [];
        let pendingOrders = [];
        let qualityControlOrders = [];
        let filteredPendingOrders = [];
        let filteredQualityControlOrders = [];
        let filteredAllOrders = [];
        let currentPostponeOrderId = null;
        
        // Inicializar la aplicación
        document.addEventListener('DOMContentLoaded', function() {
            initApp();
        });
        
        function initApp() {
            setupEventListeners();
            loadOrders();
            checkTheme();
            populateYearFilter();
            populateYearFilterCalidad();
        }
        
        function setupEventListeners() {
            // Navegación por pestañas
            document.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    const tab = this.getAttribute('data-tab');
                    switchTab(tab);
                });
            });
            
            // Pestañas de contenido
            document.querySelectorAll('.tab').forEach(tab => {
                tab.addEventListener('click', function() {
                    const tabId = this.getAttribute('data-tab');
                    switchTab(tabId);
                });
            });
            
            // Subida de archivos
            const uploadArea = document.getElementById('uploadArea');
            const fileInput = document.getElementById('pdfFile');
            
            uploadArea.addEventListener('click', function() {
                fileInput.click();
            });
            
            uploadArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                this.classList.add('dragover');
            });
            
            uploadArea.addEventListener('dragleave', function() {
                this.classList.remove('dragover');
            });
            
            uploadArea.addEventListener('drop', function(e) {
                e.preventDefault();
                this.classList.remove('dragover');
                
                if (e.dataTransfer.files.length) {
                    fileInput.files = e.dataTransfer.files;
                    updateFileName();
                }
            });
            
            fileInput.addEventListener('change', updateFileName);
            
            // Checkbox para orden de compra
            document.getElementById('hasPurchaseOrder').addEventListener('change', function() {
                const purchaseSection = document.getElementById('purchaseOrderSection');
                purchaseSection.style.display = this.checked ? 'block' : 'none';
                
                if (!this.checked) {
                    document.getElementById('purchaseOrderContent').value = '';
                }
            });
            
            // Formulario de subida
            document.getElementById('uploadForm').addEventListener('submit', handleFormSubmit);
            
            // Búsqueda
            document.getElementById('buscarPendientes').addEventListener('input', filterPendingOrders);
            document.getElementById('buscarCalidad').addEventListener('input', filterQualityControlOrders);
            document.getElementById('buscarTodas').addEventListener('input', filterAllOrders);
            
            // Filtros
            document.getElementById('filterPriority').addEventListener('change', filterPendingOrders);
            document.getElementById('sortPendientes').addEventListener('change', filterPendingOrders);
            document.getElementById('filterMonthCalidad').addEventListener('change', filterQualityControlOrders);
            document.getElementById('filterYearCalidad').addEventListener('change', filterQualityControlOrders);
            document.getElementById('sortCalidad').addEventListener('change', filterQualityControlOrders);
            document.getElementById('filterMonth').addEventListener('change', filterAllOrders);
            document.getElementById('filterYear').addEventListener('change', filterAllOrders);
            document.getElementById('sortTodas').addEventListener('change', filterAllOrders);
            
            // Modales
            setupModals();
            
            // Tema claro/oscuro
            document.getElementById('themeToggle').addEventListener('click', toggleTheme);
        }
        
        function updateFileName() {
            const fileInput = document.getElementById('pdfFile');
            const fileNameDiv = document.getElementById('fileName');
            
            if (fileInput.files.length > 0) {
                fileNameDiv.textContent = fileInput.files[0].name;
                
                // Si no se ha ingresado nombre, usar el nombre del archivo (sin extensión)
                const orderNameInput = document.getElementById('orderName');
                if (!orderNameInput.value) {
                    const fileNameWithoutExt = fileInput.files[0].name.replace('.pdf', '');
                    orderNameInput.value = fileNameWithoutExt;
                }
            } else {
                fileNameDiv.textContent = '';
            }
        }
        
        function handleFormSubmit(e) {
            e.preventDefault();
            
            const form = e.target;
            const formData = new FormData(form);
            const hasPurchaseOrder = document.getElementById('hasPurchaseOrder').checked;
            
            // Si no tiene orden de compra, asegurarse de que no se envíe contenido
            if (!hasPurchaseOrder) {
                formData.set('hasPurchaseOrder', 'false');
                formData.set('purchaseOrderContent', '');
            } else {
                formData.set('hasPurchaseOrder', 'true');
            }
            
            // Validar que se haya subido un archivo
            const fileInput = document.getElementById('pdfFile');
            if (!fileInput.files.length) {
                showToast('Debe seleccionar un archivo PDF', 'error');
                return;
            }
            
            // Validar que se haya ingresado un nombre
            const orderName = document.getElementById('orderName').value;
            if (!orderName.trim()) {
                showToast('Debe ingresar un nombre para la orden', 'error');
                return;
            }
            
            // Validar que se haya ingresado una fecha
            const orderDate = document.getElementById('orderDate').value;
            if (!orderDate) {
                showToast('Debe ingresar una fecha de entrega para la orden', 'error');
                return;
            }
            
            // Enviar formulario
            uploadOrder(formData);
        }
        
        function uploadOrder(formData) {
            const messageDiv = document.getElementById('uploadMessage');
            messageDiv.innerHTML = '<div class="alert alert-info"><i class="fas fa-spinner fa-spin"></i> Subiendo orden...</div>';
            
            // Mostrar el spinner en el botón también
            const submitBtn = document.querySelector('#uploadForm button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo...';
            submitBtn.disabled = true;
            
            fetch(\`\${API_BASE_URL}/api/upload\`, {
                method: 'POST',
                body: formData
            })
            .then(response => {
                // Restaurar el botón primero
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
                
                if (!response.ok) {
                    return response.json().then(errorData => {
                        throw new Error(errorData.message || 'Error en el servidor');
                    });
                }
                return response.json();
            })
            .then(data => {
                if (data.message) {
                    messageDiv.innerHTML = \`<div class="alert alert-success">\${data.message}</div>\`;
                    showToast(data.message, 'success');
                    
                    // Limpiar el formulario
                    document.getElementById('uploadForm').reset();
                    document.getElementById('fileName').textContent = '';
                    document.getElementById('purchaseOrderSection').style.display = 'none';
                    document.getElementById('hasPurchaseOrder').checked = false;
                    
                    // Recargar las órdenes después de un breve delay
                    setTimeout(() => {
                        loadOrders();
                    }, 1000);
                    
                } else {
                    throw new Error('Respuesta del servidor inválida');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                // Asegurarse de restaurar el botón en caso de error
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
                
                messageDiv.innerHTML = \`<div class="alert alert-danger">Error al subir la orden: \${error.message}</div>\`;
                showToast(\`Error al subir la orden: \${error.message}\`, 'error');
            });
        }
        
        function loadOrders() {
            fetch(\`\${API_BASE_URL}/api/orders\`)
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Error al cargar las órdenes');
                    }
                    return response.json();
                })
                .then(orders => {
                    allOrders = orders;
                    
                    // Ordenar las órdenes pendientes por prioridad y fecha
                    pendingOrders = orders
                        .filter(order => order.status === 'pendiente')
                        .sort((a, b) => {
                            // Primero por prioridad
                            const priorityOrder = { alta: 1, media: 2, baja: 3 };
                            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                                return priorityOrder[a.priority] - priorityOrder[b.priority];
                            }
                            
                            // Luego por fecha (más próximas primero)
                            return new Date(a.date) - new Date(b.date);
                        });
                    
                    // Órdenes en control de calidad (completadas pero no finalizadas)
                    qualityControlOrders = orders
                        .filter(order => order.status === 'control-calidad')
                        .sort((a, b) => {
                            // Ordenar por fecha de ingreso a control de calidad (más recientes primero)
                            return new Date(b.qualityControlDate || b.completedDate) - new Date(a.qualityControlDate || a.completedDate);
                        });
                    
                    renderPendingOrders();
                    renderQualityControlOrders();
                    renderAllOrders();
                })
                .catch(error => {
                    console.error('Error cargando órdenes:', error);
                    document.getElementById('statusPendientes').innerHTML = '<div class="alert alert-danger">Error al cargar las órdenes</div>';
                    document.getElementById('statusCalidad').innerHTML = '<div class="alert alert-danger">Error al cargar las órdenes</div>';
                    document.getElementById('statusTodas').innerHTML = '<div class="alert alert-danger">Error al cargar las órdenes</div>';
                });
        }
        
        function renderPendingOrders() {
            const tbody = document.getElementById('pendingOrders');
            const statusDiv = document.getElementById('statusPendientes');
            
            if (pendingOrders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="no-orders">No hay órdenes pendientes</td></tr>';
                statusDiv.innerHTML = '<i class="fas fa-info-circle"></i> No hay órdenes pendientes';
                return;
            }
            
            // Aplicar filtros
            filterPendingOrders();
        }
        
        function renderFilteredPendingOrders() {
            const tbody = document.getElementById('pendingOrders');
            const statusDiv = document.getElementById('statusPendientes');
            
            statusDiv.innerHTML = \`<i class="fas fa-info-circle"></i> Mostrando \${filteredPendingOrders.length} de \${pendingOrders.length} órdenes pendientes\`;
            
            tbody.innerHTML = filteredPendingOrders.map(order => {
                const today = new Date();
                const deliveryDate = new Date(order.date);
                const isOverdue = deliveryDate < today;
                const rowClass = isOverdue ? 'overdue-row' : \`priority-\${order.priority || 'media'}\`;
                
                return \`
                <tr class="\${rowClass}">
                    <td>
                        <span class="badge \${getPriorityBadgeClass(order.priority)}">
                            <i class="\${getPriorityIcon(order.priority)}"></i> \${getPriorityText(order.priority)}
                        </span>
                    </td>
                    <td>\${order.name}</td>
                    <td>\${formatDate(order.date)} \${isOverdue ? '<i class="fas fa-exclamation-triangle text-danger" title="Orden vencida"></i>' : ''}</td>
                    <td>\${formatDate(order.uploadDate)}</td>
                    <td>
                        \${isOverdue ? 
                            '<span class="badge badge-overdue"><i class="fas fa-clock"></i> Vencida</span>' : 
                            '<span class="badge badge-warning"><i class="fas fa-clock"></i> Pendiente</span>'
                        }
                    </td>
                    <td>
                        <a href="\${API_BASE_URL}/api/files/\${order.fileName}" target="_blank" class="btn btn-sm btn-outline-primary">
                            <i class="fas fa-eye"></i> Ver
                        </a>
                        <a href="\${API_BASE_URL}/api/download/\${order.fileName}" class="btn btn-sm btn-outline-secondary">
                            <i class="fas fa-download"></i> Descargar
                        </a>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-success complete-order" data-id="\${order.id}">
                            <i class="fas fa-check"></i> Completar
                        </button>
                        \${isOverdue ? \`
                        <button class="btn btn-sm btn-warning postpone-order" data-id="\${order.id}">
                            <i class="fas fa-calendar-plus"></i> Aplazar
                        </button>
                        \` : ''}
                        \${order.hasPurchaseOrder && order.purchaseOrderContent ? \`
                        <button class="btn btn-sm btn-info view-purchases" data-id="\${order.id}">
                            <i class="fas fa-shopping-cart"></i> Ver Orden Compra
                        </button>
                        \` : ''}
                        <button class="btn btn-sm btn-danger delete-order" data-id="\${order.id}">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </td>
                </tr>
            \`}).join('');
            
            // Agregar eventos a los botones
            addOrderEventListeners('pendingOrders');
        }
        
        // ... (el resto del JavaScript se mantiene igual, solo cambian las URLs para usar API_BASE_URL)
        
        // Función completeOrder corregida
        function completeOrder(orderId) {
            if (!confirm('¿Estás seguro de que deseas marcar esta orden como completada y enviarla a Control de Calidad?')) {
                return;
            }
            
            const completedDate = new Date().toISOString().split('T')[0];
            
            fetch(\`\${API_BASE_URL}/api/orders/\${orderId}\`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    status: 'control-calidad',
                    completedDate: completedDate,
                    qualityControlDate: completedDate
                })
            })
            .then(response => {
                if (!response.ok) {
                    return response.json().then(errorData => {
                        throw new Error(errorData.message || 'Error en el servidor');
                    });
                }
                return response.json();
            })
            .then(data => {
                showToast('Orden completada correctamente y enviada a control de calidad', 'success');
                loadOrders();
            })
            .catch(error => {
                console.error('Error:', error);
                showToast('Error al completar la orden: ' + error.message, 'error');
            });
        }
        
        // ... (el resto de las funciones JavaScript se mantienen igual)
        
    </script>
</body>
</html>
  `);
});

// Rutas de la API
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/upload', upload.single('pdfFile'), (req, res) => {
  try {
    const { orderName, orderDate, orderPriority, hasPurchaseOrder, purchaseOrderContent } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: 'No se ha subido ningún archivo PDF' });
    }

    const newOrder = {
      id: nextId++,
      name: orderName,
      date: orderDate,
      uploadDate: new Date().toISOString().split('T')[0],
      status: 'pendiente',
      priority: orderPriority,
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      hasPurchaseOrder: hasPurchaseOrder === 'true',
      purchaseOrderContent: purchaseOrderContent || ''
    };

    orders.push(newOrder);
    
    res.json({ 
      message: 'Orden subida correctamente',
      order: newOrder
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al subir la orden: ' + error.message });
  }
});

app.patch('/api/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const updates = req.body;
  
  const orderIndex = orders.findIndex(order => order.id === orderId);
  
  if (orderIndex === -1) {
    return res.status(404).json({ message: 'Orden no encontrada' });
  }

  // Actualizar la orden
  orders[orderIndex] = { ...orders[orderIndex], ...updates };
  
  res.json({ 
    message: 'Orden actualizada correctamente',
    order: orders[orderIndex]
  });
});

app.delete('/api/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  
  const orderIndex = orders.findIndex(order => order.id === orderId);
  
  if (orderIndex === -1) {
    return res.status(404).json({ message: 'Orden no encontrada' });
  }

  // Eliminar archivo físico si existe
  const order = orders[orderIndex];
  const filePath = path.join(__dirname, 'uploads', order.fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  orders.splice(orderIndex, 1);
  
  res.json({ message: 'Orden eliminada correctamente' });
});

app.get('/api/files/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'uploads', filename);
  
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ message: 'Archivo no encontrado' });
  }
});

app.get('/api/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'uploads', filename);
  
  if (fs.existsSync(filePath)) {
    const order = orders.find(o => o.fileName === filename);
    const originalName = order ? order.originalFileName : filename;
    
    res.download(filePath, originalName);
  } else {
    res.status(404).json({ message: 'Archivo no encontrado' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor LENSOR corriendo en puerto ${PORT}`);
  console.log(`Frontend disponible en: http://localhost:${PORT}`);
});

// Agrega esto después de las rutas existentes en server.js

// Ruta de salud para verificar que el servidor funciona
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Servidor LENSOR funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});

// Middleware para manejar errores 404
app.use((req, res) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

// Middleware para manejar errores generales
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ message: 'Error interno del servidor' });
});