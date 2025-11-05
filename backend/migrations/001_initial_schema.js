/**
 * Database migration using node-pg-migrate
 * This migration creates the initial database schema
 */
exports.up = (pgm) => {
  // Users table
  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    email: { type: 'varchar(255)', notNull: true, unique: true },
    password_hash: { type: 'varchar(255)', notNull: true },
    first_name: { type: 'varchar(100)', notNull: true },
    last_name: { type: 'varchar(100)', notNull: true },
    email_verified: { type: 'boolean', default: false },
    kyc_status: { type: 'varchar(20)', default: 'pending' },
    sumsub_applicant_id: { type: 'varchar(255)' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.addConstraint('users', 'users_kyc_status_check', {
    check: "kyc_status IN ('pending', 'approved', 'rejected')",
  });

  pgm.createIndex('users', 'email');
  pgm.createIndex('users', 'kyc_status');

  // Transactions table
  pgm.createTable('transactions', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    user_id: { type: 'uuid', notNull: true, references: 'users(id)', onDelete: 'CASCADE' },
    amount: { type: 'decimal(15, 2)', notNull: true },
    currency: { type: 'varchar(3)', notNull: true },
    payment_method: { type: 'varchar(20)', notNull: true },
    payment_provider_id: { type: 'varchar(255)', notNull: true },
    status: { type: 'varchar(20)', default: 'pending' },
    fraud_check_score: { type: 'integer' },
    fraud_check_reasons: { type: 'jsonb' },
    metadata: { type: 'jsonb' },
    device_id: { type: 'varchar(255)' },
    ip_address: { type: 'varchar(45)' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.addConstraint('transactions', 'transactions_payment_method_check', {
    check: "payment_method IN ('stripe', 'paypal')",
  });

  pgm.addConstraint('transactions', 'transactions_status_check', {
    check: "status IN ('pending', 'completed', 'failed', 'refunded')",
  });

  pgm.createIndex('transactions', 'user_id');
  pgm.createIndex('transactions', 'status');
  pgm.createIndex('transactions', 'created_at');
  pgm.createIndex('transactions', 'payment_provider_id');

  // Function to update updated_at timestamp
  pgm.createFunction(
    'update_updated_at_column',
    [],
    {
      returns: 'trigger',
      language: 'plpgsql',
      replace: true,
    },
    `
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    `
  );

  // Triggers
  pgm.createTrigger('users', 'update_users_updated_at', {
    when: 'BEFORE',
    operation: 'UPDATE',
    function: 'update_updated_at_column',
    level: 'ROW',
  });

  pgm.createTrigger('transactions', 'update_transactions_updated_at', {
    when: 'BEFORE',
    operation: 'UPDATE',
    function: 'update_updated_at_column',
    level: 'ROW',
  });
};

exports.down = (pgm) => {
  pgm.dropTrigger('transactions', 'update_transactions_updated_at');
  pgm.dropTrigger('users', 'update_users_updated_at');
  pgm.dropFunction('update_updated_at_column', []);
  pgm.dropTable('transactions');
  pgm.dropTable('users');
};
