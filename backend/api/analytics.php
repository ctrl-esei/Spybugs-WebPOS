<?php
require_once __DIR__ . '/../config/config.php';

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Pragma: no-cache");
header("Expires: 0");

function appendOrdersDateWhere(string $baseWhere, bool $useDateFilter): string
{
    if (!$useDateFilter) {
        return $baseWhere;
    }

    $clause = "created_at >= :from AND created_at < :to";

    $baseWhere = trim($baseWhere);
    if ($baseWhere === '') {
        return " WHERE $clause";
    }
    return $baseWhere . " AND $clause";
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed"]);
    exit;
}

try {
    $range     = isset($_GET['range']) ? strtolower(trim($_GET['range'])) : 'all';
    $fromParam = $_GET['from'] ?? null;
    $toParam   = $_GET['to']   ?? null;

    $useDateFilter = false;
    $fromDateTime  = null;
    $toDateTime    = null;
    $label         = 'All time';

    $today = new DateTimeImmutable('today');

    switch ($range) {
        case 'today':
            $fromDateTime  = $today->setTime(0, 0, 0);
            $toDateTime    = $fromDateTime->modify('+1 day');
            $useDateFilter = true;
            $label         = 'Today';
            break;

        case 'week':
            $fromDateTime  = $today->modify('monday this week')->setTime(0, 0, 0);
            $toDateTime    = $fromDateTime->modify('+1 week');
            $useDateFilter = true;
            $label         = 'This week';
            break;

        case 'month':
            $fromDateTime  = $today->modify('first day of this month')->setTime(0, 0, 0);
            $toDateTime    = $fromDateTime->modify('+1 month');
            $useDateFilter = true;
            $label         = 'This month';
            break;

        case 'year':
            $year          = (int)$today->format('Y');
            $fromDateTime  = (new DateTimeImmutable())->setDate($year, 1, 1)->setTime(0, 0, 0);
            $toDateTime    = $fromDateTime->modify('+1 year');
            $useDateFilter = true;
            $label         = 'This year';
            break;

        case 'specific-month':
            $month = isset($_GET['month']) ? (int)$_GET['month'] : 0;
            $year  = isset($_GET['year'])  ? (int)$_GET['year']  : 0;

            if ($month >= 1 && $month <= 12 && $year >= 2000) {
                $fromDateTime = (new DateTimeImmutable())
                    ->setDate($year, $month, 1)
                    ->setTime(0, 0, 0);

                $toDateTime = $fromDateTime->modify('+1 month');

                $useDateFilter = true;
                $label = sprintf(
                    'Specific month: %s %d',
                    date('F', mktime(0, 0, 0, $month, 1)),
                    $year
                );
            } else {
                $range = 'all';
                $label = 'All time';
            }
            break;

        case 'custom':
            if ($fromParam && $toParam) {
                $fromDate = DateTimeImmutable::createFromFormat('Y-m-d', $fromParam);
                $toDate   = DateTimeImmutable::createFromFormat('Y-m-d', $toParam);

                if ($fromDate && $toDate) {
                    // [from 00:00, day after "to" 00:00)
                    $fromDateTime  = $fromDate->setTime(0, 0, 0);
                    $toDateTime    = $toDate->modify('+1 day')->setTime(0, 0, 0);
                    $useDateFilter = true;

                    $label = sprintf(
                        'Custom range: %s to %s',
                        $fromDate->format('Y-m-d'),
                        $toDate->format('Y-m-d')
                    );
                }
            }
            if (!$useDateFilter) {
                $range = 'all';
                $label = 'All time';
            }
            break;

        case 'all':
        default:
            $range = 'all';
            $label = 'All time';
            $useDateFilter = false;
            break;
    }

    $params = [];
    $fromStr = null;
    $toStr   = null;

    if ($useDateFilter && $fromDateTime && $toDateTime) {
        $fromStr = $fromDateTime->format('Y-m-d H:i:s');
        $toStr   = $toDateTime->format('Y-m-d H:i:s');
        $params[':from'] = $fromStr;
        $params[':to']   = $toStr;
    }

    $amountColumn = 'total_amount';
    $check = $pdo->query("SHOW COLUMNS FROM `orders` LIKE 'total_amount'");
    if (!$check->fetch(PDO::FETCH_ASSOC)) {
        $amountColumn = 'total';
    }

    $itemLineColumn = 'line_total';
    $check2 = $pdo->query("SHOW COLUMNS FROM `order_items` LIKE 'line_total'");
    if (!$check2->fetch(PDO::FETCH_ASSOC)) {
        $itemLineColumn = 'total_price';
    }

    $sql = "
        SELECT COALESCE(SUM(`{$amountColumn}`), 0)
        FROM orders
        WHERE payment_status = 'paid'
    ";
    if ($useDateFilter) {
        $sql .= " AND created_at >= :from AND created_at < :to";
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $totalRevenue = (float)$stmt->fetchColumn();

    $sqlOrders = "SELECT COUNT(*) FROM orders";
    $sqlOrders .= appendOrdersDateWhere('', $useDateFilter);

    $stmt = $pdo->prepare($sqlOrders);
    $stmt->execute($params);
    $totalOrders = (int)$stmt->fetchColumn();

    $sql = "
        SELECT COALESCE(SUM(`{$amountColumn}`), 0)
        FROM orders
        WHERE payment_status = 'unpaid'
    ";
    if ($useDateFilter) {
        $sql .= " AND created_at >= :from AND created_at < :to";
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $pendingPayments = (float)$stmt->fetchColumn();

    $sqlCustomers = "
        SELECT COUNT(DISTINCT customer_name)
        FROM orders
    ";
    $sqlCustomers .= appendOrdersDateWhere('', $useDateFilter);

    $stmt = $pdo->prepare($sqlCustomers);
    $stmt->execute($params);
    $customers = (int)$stmt->fetchColumn();

    $statusCounts = [
        "pending"     => 0,
        "in_progress" => 0,
        "completed"   => 0,
        "cancelled"   => 0,
    ];

    $sqlStatus = "
        SELECT status, COUNT(*) AS cnt
        FROM orders
    ";
    $sqlStatus .= appendOrdersDateWhere('', $useDateFilter);
    $sqlStatus .= " GROUP BY status";

    $stmt = $pdo->prepare($sqlStatus);
    $stmt->execute($params);

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $statusRaw = strtolower(trim($row['status']));

        $map = [
            "pending"     => "pending",
            "in-queue"    => "in_progress",
            "printing"    => "in_progress",
            "ready"       => "in_progress",
            "in_progress" => "in_progress",
            "released"    => "completed",
            "completed"   => "completed",
            "cancelled"   => "cancelled",
        ];

        $mapped = $map[$statusRaw] ?? 'pending';
        if (isset($statusCounts[$mapped])) {
            $statusCounts[$mapped] += (int)$row['cnt'];
        }
    }

    $categoryTotals = [
        "Print Papers"      => 0,
        "Picture Packages"  => 0,
        "Online Assistance" => 0,
        "Other Services"    => 0,
        "Other"             => 0,
    ];

    $sqlItems = "
        SELECT oi.item_name, SUM(oi.`{$itemLineColumn}`) AS revenue
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
    ";
    if ($useDateFilter) {
        $sqlItems .= " WHERE o.created_at >= :from AND o.created_at < :to";
    }
    $sqlItems .= " GROUP BY oi.item_name";

    $stmt = $pdo->prepare($sqlItems);
    $stmt->execute($params);

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $itemName = $row['item_name'] ?? '';
        $name     = strtolower($itemName);
        $amount   = (float)$row['revenue'];

        if (
            strpos($name, 'a4')          !== false ||
            strpos($name, 'a3')          !== false ||
            strpos($name, 'short')       !== false ||
            strpos($name, 'long')        !== false ||
            strpos($name, 'board')       !== false ||
            strpos($name, 'glossy')      !== false ||
            strpos($name, 'sticker')     !== false ||
            strpos($name, 'transparent') !== false
        ) {
            $categoryTotals['Print Papers'] += $amount;
            continue;
        }

        if (
            strpos($name, 'package')     !== false ||
            strpos($name, 'wallet')      !== false ||
            strpos($name, '3r')          !== false ||
            strpos($name, '4r')          !== false ||
            strpos($name, '5r')          !== false ||
            strpos($name, '2x2')         !== false ||
            strpos($name, '1x1')         !== false ||
            strpos($name, 'passport')    !== false ||
            strpos($name, 'photo')       !== false
        ) {
            $categoryTotals['Picture Packages'] += $amount;
            continue;
        }

        if (
            strpos($name, 'police clearance') !== false ||
            strpos($name, 'sss')              !== false ||
            strpos($name, 'nbi')              !== false ||
            strpos($name, 'pag-ibig')         !== false ||
            strpos($name, 'pag ibig')         !== false ||
            strpos($name, 'peos')             !== false ||
            strpos($name, 'e-reg')            !== false ||
            strpos($name, 'passport')         !== false ||
            strpos($name, 'psa')              !== false ||
            strpos($name, 'balik-manggagawa') !== false ||
            strpos($name, 'oec')              !== false ||
            strpos($name, 'online')           !== false ||
            strpos($name, 'assist')           !== false
        ) {
            $categoryTotals['Online Assistance'] += $amount;
            continue;
        }

        if (
            strpos($name, 'install')   !== false ||
            strpos($name, 'format')    !== false ||
            strpos($name, 'repair')    !== false ||
            strpos($name, 'laminate')  !== false ||
            strpos($name, 'resume')    !== false ||
            strpos($name, 'typing')    !== false ||
            strpos($name, 'layout')    !== false ||
            strpos($name, 'service')   !== false
        ) {
            $categoryTotals['Other Services'] += $amount;
            continue;
        }

        $categoryTotals['Other'] += $amount;
    }

    echo json_encode([
        "status" => "success",
        "meta"   => [
            "range" => $range,
            "from"  => $fromStr,
            "to"    => $toStr,
            "label" => $label,
        ],
        "analytics" => [
            "totalRevenue"    => $totalRevenue,
            "totalOrders"     => $totalOrders,
            "pendingPayments" => $pendingPayments,
            "customers"       => $customers,
            "statusCounts"    => $statusCounts,
            "categoryTotals"  => $categoryTotals,
        ],
    ]);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "status"  => "error",
        "message" => "Server error while calculating analytics.",
        "error"   => $e->getMessage(),
    ]);
}
