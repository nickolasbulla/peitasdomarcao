<?php
header('Content-Type: application/json; charset=utf-8');
require_once 'config.php';

$action = $_REQUEST['action'] ?? '';

try {
    $db = getDB();

    switch ($action) {

        // ── Quadro completo ──────────────────────────────────────────────
        case 'get_board':
            $cols = $db->query('SELECT * FROM colunas ORDER BY ordem ASC')->fetchAll();
            foreach ($cols as &$col) {
                $stmt = $db->prepare('SELECT * FROM cards WHERE coluna_id = ? ORDER BY ordem ASC');
                $stmt->execute([$col['id']]);
                $col['cards'] = $stmt->fetchAll();
            }
            echo json_encode(['ok' => true, 'data' => $cols]);
            break;

        // ── Colunas ──────────────────────────────────────────────────────
        case 'add_coluna':
            $nome = trim($_POST['nome'] ?? 'Nova Coluna');
            $cor  = $_POST['cor'] ?? '#6366f1';
            $row  = $db->query('SELECT COALESCE(MAX(ordem), -1) + 1 AS prox FROM colunas')->fetch();
            $stmt = $db->prepare('INSERT INTO colunas (nome, ordem, cor) VALUES (?, ?, ?)');
            $stmt->execute([$nome, $row['prox'], $cor]);
            echo json_encode(['ok' => true, 'id' => $db->lastInsertId()]);
            break;

        case 'update_coluna':
            $stmt = $db->prepare('UPDATE colunas SET nome = ?, cor = ? WHERE id = ?');
            $stmt->execute([trim($_POST['nome']), $_POST['cor'], $_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'delete_coluna':
            $stmt = $db->prepare('DELETE FROM colunas WHERE id = ?');
            $stmt->execute([$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'reorder_colunas':
            $ordens = json_decode($_POST['ordens'] ?? '[]', true);
            $stmt = $db->prepare('UPDATE colunas SET ordem = ? WHERE id = ?');
            foreach ($ordens as $item) {
                $stmt->execute([$item['ordem'], $item['id']]);
            }
            echo json_encode(['ok' => true]);
            break;

        // ── Cards ────────────────────────────────────────────────────────
        case 'add_card':
            $coluna_id = (int)$_POST['coluna_id'];
            $row = $db->prepare('SELECT COALESCE(MAX(ordem), -1) + 1 AS prox FROM cards WHERE coluna_id = ?');
            $row->execute([$coluna_id]);
            $ordem = $row->fetch()['prox'];

            $stmt = $db->prepare('INSERT INTO cards (coluna_id, titulo, descricao, valor, valor_cobrado, custo, valor_comissao, comissao, ordem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                $coluna_id,
                trim($_POST['titulo']),
                trim($_POST['descricao'] ?? ''),
                (float)str_replace(',', '.', $_POST['valor']          ?? '0'),
                (float)str_replace(',', '.', $_POST['valor_cobrado']  ?? '0'),
                (float)str_replace(',', '.', $_POST['custo']          ?? '0'),
                (float)str_replace(',', '.', $_POST['valor_comissao'] ?? '0'),
                (float)str_replace(',', '.', $_POST['comissao']       ?? '0'),
                $ordem,
            ]);
            $id = $db->lastInsertId();
            $card = $db->prepare('SELECT * FROM cards WHERE id = ?');
            $card->execute([$id]);
            echo json_encode(['ok' => true, 'data' => $card->fetch()]);
            break;

        case 'update_card':
            $stmt = $db->prepare('UPDATE cards SET titulo = ?, descricao = ?, valor = ?, valor_cobrado = ?, custo = ?, valor_comissao = ?, comissao = ? WHERE id = ?');
            $stmt->execute([
                trim($_POST['titulo']),
                trim($_POST['descricao'] ?? ''),
                (float)str_replace(',', '.', $_POST['valor']          ?? '0'),
                (float)str_replace(',', '.', $_POST['valor_cobrado']  ?? '0'),
                (float)str_replace(',', '.', $_POST['custo']          ?? '0'),
                (float)str_replace(',', '.', $_POST['valor_comissao'] ?? '0'),
                (float)str_replace(',', '.', $_POST['comissao']       ?? '0'),
                (int)$_POST['id'],
            ]);
            $card = $db->prepare('SELECT * FROM cards WHERE id = ?');
            $card->execute([$_POST['id']]);
            echo json_encode(['ok' => true, 'data' => $card->fetch()]);
            break;

        case 'delete_card':
            $stmt = $db->prepare('DELETE FROM cards WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'move_card':
            $stmt = $db->prepare('UPDATE cards SET coluna_id = ?, ordem = ? WHERE id = ?');
            $stmt->execute([(int)$_POST['coluna_id'], (int)$_POST['ordem'], (int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'reorder_cards':
            $ordens = json_decode($_POST['ordens'] ?? '[]', true);
            $stmt = $db->prepare('UPDATE cards SET coluna_id = ?, ordem = ? WHERE id = ?');
            foreach ($ordens as $item) {
                $stmt->execute([$item['coluna_id'], $item['ordem'], $item['id']]);
            }
            echo json_encode(['ok' => true]);
            break;

        default:
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Ação desconhecida']);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
