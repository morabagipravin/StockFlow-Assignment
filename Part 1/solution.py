@app.route('/api/products', methods=['POST'])
def create_product():
    data = request.get_json()

    # Validate required fields
    if not data.get('name') or not data.get('sku') or not data.get('price'):
        return {"error": "Missing required fields"}, 400

    # SKU must be unique
    existing = Product.query.filter_by(sku=data['sku']).first()
    if existing:
        return {"error": "SKU already exists"}, 400

    try:
        # Create global product (no warehouse_id here)
        product = Product(
            name=data['name'],
            sku=data['sku'],
            price=float(data['price'])   # ensure decimal
        )
        db.session.add(product)
        db.session.flush()  # get product.id without full commit

        # Create inventory for given warehouse
        inventory = Inventory(
            product_id=product.id,
            warehouse_id=data['warehouse_id'],
            quantity=data.get('initial_quantity', 0)  # default 0
        )
        db.session.add(inventory)

        # Commit all at once (atomic)
        db.session.commit()

        return {"message": "Product created", "product_id": product.id}, 201

    except Exception as e:
        db.session.rollback()
        return {"error": str(e)}, 500
