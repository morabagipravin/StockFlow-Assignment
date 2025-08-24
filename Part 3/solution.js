// GET /api/companies/:companyId/alerts/low-stock
app.get("/api/companies/:companyId/alerts/low-stock", async (req, res) => {
  const { companyId } = req.params;

  try {
    // Example query (pseudo, adapt for your ORM/DB)
    const rows = await db.query(`
      SELECT p.id as product_id, p.name as product_name, p.sku,
             w.id as warehouse_id, w.name as warehouse_name,
             i.quantity as current_stock, p.low_stock_threshold as threshold,
             s.id as supplier_id, s.name as supplier_name, s.contact_info as supplier_contact
      FROM products p
      JOIN inventory i ON i.product_id = p.id
      JOIN warehouses w ON w.id = i.warehouse_id
      LEFT JOIN supplier_products sp ON sp.product_id = p.id
      LEFT JOIN suppliers s ON s.id = sp.supplier_id
      WHERE p.company_id = $1
        AND i.quantity < p.low_stock_threshold
        AND p.id IN (
            SELECT product_id FROM sales_activity
            WHERE company_id = $1
              AND last_sale_date >= NOW() - INTERVAL '30 days'
        )
    `, [companyId]);

    const alerts = rows.map(r => ({
      product_id: r.product_id,
      product_name: r.product_name,
      sku: r.sku,
      warehouse_id: r.warehouse_id,
      warehouse_name: r.warehouse_name,
      current_stock: r.current_stock,
      threshold: r.threshold,
      days_until_stockout: Math.floor(r.current_stock / 1) || 0, // simple calc
      supplier: r.supplier_id ? {
        id: r.supplier_id,
        name: r.supplier_name,
        contact_email: r.supplier_contact
      } : null
    }));

    res.json({ alerts, total_alerts: alerts.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
