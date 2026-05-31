<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Peitas do Marcão — Kanban</title>
    <link rel="stylesheet" href="assets/style.css?v=8">
</head>
<body>

<header>
    <h1>⚽ Peitas do Marcão <span>kanban</span></h1>
    <div class="header-actions">
        <button class="btn btn-ghost" onclick="openAddColuna()">＋ Nova coluna</button>
    </div>
</header>

<div id="board">
    <p style="color:#64748b;font-size:.9rem;margin:auto">Carregando...</p>
</div>

<div id="toast-container"></div>

<script src="assets/sortable.min.js"></script>
<script src="assets/app.js?v=8"></script>
</body>
</html>
