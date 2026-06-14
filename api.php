<?php
header('Content-Type: application/json; charset=utf-8');
require_once 'config.php';

$action = $_REQUEST['action'] ?? '';

try {
    switch ($action) {

        // ── Quadro completo ──────────────────────────────────────────────
        case 'get_board':
            $cols  = supabase('GET', 'colunas', [], ['select' => '*', 'order' => 'ordem.asc']);
            $cards = supabase('GET', 'cards',   [], ['select' => '*', 'order' => 'ordem.asc']);

            $cardsByCol = [];
            foreach ($cards as $card) {
                $cardsByCol[$card['coluna_id']][] = $card;
            }
            foreach ($cols as &$col) {
                $col['cards'] = $cardsByCol[$col['id']] ?? [];
            }
            echo json_encode(['ok' => true, 'data' => $cols]);
            break;

        // ── Colunas ──────────────────────────────────────────────────────
        case 'add_coluna':
            $nome = trim($_POST['nome'] ?? 'Nova Coluna');
            $cor  = $_POST['cor'] ?? '#6366f1';
            $last = supabase('GET', 'colunas', [], ['select' => 'ordem', 'order' => 'ordem.desc', 'limit' => '1']);
            $ordem = isset($last[0]) ? $last[0]['ordem'] + 1 : 0;

            $result = supabase('POST', 'colunas', ['nome' => $nome, 'ordem' => $ordem, 'cor' => $cor]);
            echo json_encode(['ok' => true, 'id' => $result[0]['id']]);
            break;

        case 'update_coluna':
            supabase('PATCH', 'colunas', ['nome' => trim($_POST['nome']), 'cor' => $_POST['cor']], ['id' => 'eq.' . (int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'delete_coluna':
            supabase('DELETE', 'colunas', [], ['id' => 'eq.' . (int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'reorder_colunas':
            $ordens = json_decode($_POST['ordens'] ?? '[]', true);
            foreach ($ordens as $item) {
                supabase('PATCH', 'colunas', ['ordem' => $item['ordem']], ['id' => 'eq.' . (int)$item['id']]);
            }
            echo json_encode(['ok' => true]);
            break;

        // ── Cards ────────────────────────────────────────────────────────
        case 'add_card':
            $coluna_id = (int)$_POST['coluna_id'];
            $last = supabase('GET', 'cards', [], ['select' => 'ordem', 'coluna_id' => 'eq.' . $coluna_id, 'order' => 'ordem.desc', 'limit' => '1']);
            $ordem = isset($last[0]) ? $last[0]['ordem'] + 1 : 0;

            $result = supabase('POST', 'cards', [
                'coluna_id'      => $coluna_id,
                'titulo'         => trim($_POST['titulo']),
                'descricao'      => trim($_POST['descricao'] ?? ''),
                'valor'          => (float)str_replace(',', '.', $_POST['valor']          ?? '0'),
                'valor_cobrado'  => (float)str_replace(',', '.', $_POST['valor_cobrado']  ?? '0'),
                'custo'          => (float)str_replace(',', '.', $_POST['custo']          ?? '0'),
                'valor_comissao' => (float)str_replace(',', '.', $_POST['valor_comissao'] ?? '0'),
                'comissao'       => (float)str_replace(',', '.', $_POST['comissao']       ?? '0'),
                'ordem'          => $ordem,
            ]);
            echo json_encode(['ok' => true, 'data' => $result[0]]);
            break;

        case 'update_card':
            $result = supabase('PATCH', 'cards', [
                'titulo'         => trim($_POST['titulo']),
                'descricao'      => trim($_POST['descricao'] ?? ''),
                'valor'          => (float)str_replace(',', '.', $_POST['valor']          ?? '0'),
                'valor_cobrado'  => (float)str_replace(',', '.', $_POST['valor_cobrado']  ?? '0'),
                'custo'          => (float)str_replace(',', '.', $_POST['custo']          ?? '0'),
                'valor_comissao' => (float)str_replace(',', '.', $_POST['valor_comissao'] ?? '0'),
                'comissao'       => (float)str_replace(',', '.', $_POST['comissao']       ?? '0'),
            ], ['id' => 'eq.' . (int)$_POST['id']]);
            echo json_encode(['ok' => true, 'data' => $result[0]]);
            break;

        case 'delete_card':
            supabase('DELETE', 'cards', [], ['id' => 'eq.' . (int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'move_card':
            supabase('PATCH', 'cards', ['coluna_id' => (int)$_POST['coluna_id'], 'ordem' => (int)$_POST['ordem']], ['id' => 'eq.' . (int)$_POST['id']]);
            echo json_encode(['ok' => true]);
            break;

        case 'reorder_cards':
            $ordens = json_decode($_POST['ordens'] ?? '[]', true);
            foreach ($ordens as $item) {
                supabase('PATCH', 'cards', ['coluna_id' => $item['coluna_id'], 'ordem' => $item['ordem']], ['id' => 'eq.' . (int)$item['id']]);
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
