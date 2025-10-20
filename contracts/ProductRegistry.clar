(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-MAX-QUANTITY u101)
(define-constant ERR-INVALID-PRICE u102)
(define-constant ERR-INVALID-EXPIRY u103)
(define-constant ERR-INVALID-QUALITY-RATE u104)
(define-constant ERR-INVALID-APPROVAL-THRESHOLD u105)
(define-constant ERR-PRODUCT-ALREADY-EXISTS u106)
(define-constant ERR-PRODUCT-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u109)
(define-constant ERR-INVALID-MIN-QUANTITY u110)
(define-constant ERR-INVALID-MAX-PRICE u111)
(define-constant ERR-PRODUCT-UPDATE-NOT-ALLOWED u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-MAX-PRODUCTS-EXCEEDED u114)
(define-constant ERR-INVALID-PRODUCT-TYPE u115)
(define-constant ERR-INVALID-SUSTAINABILITY-RATE u116)
(define-constant ERR-INVALID-GRACE-PERIOD u117)
(define-constant ERR-INVALID-LOCATION u118)
(define-constant ERR-INVALID-CURRENCY u119)
(define-constant ERR-INVALID-STATUS u120)
(define-constant ERR-INVALID-HASH u121)
(define-constant ERR-INVALID-ORIGIN u122)
(define-constant ERR-INVALID-METADATA u123)
(define-constant ERR-INVALID-BATCH_SIZE u124)
(define-constant ERR-INVALID-SUPPLIER u125)

(define-data-var next-product-id uint u0)
(define-data-var max-products uint u10000)
(define-data-var registration-fee uint u500)
(define-data-var authority-contract (optional principal) none)

(define-map products
  uint
  {
    hash: (buff 32),
    producer: principal,
    origin: (string-ascii 100),
    timestamp: uint,
    metadata: (string-ascii 256),
    product-type: (string-ascii 50),
    sustainability-rate: uint,
    grace-period: uint,
    location: (string-ascii 100),
    currency: (string-ascii 20),
    status: bool,
    min-quantity: uint,
    max-price: uint,
    max-quantity: uint,
    price: uint,
    expiry: uint,
    quality-rate: uint,
    approval-threshold: uint,
    batch-size: uint,
    supplier: principal
  }
)

(define-map products-by-hash
  (buff 32)
  uint)

(define-map product-updates
  uint
  {
    update-hash: (buff 32),
    update-max-quantity: uint,
    update-price: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-product (id uint))
  (map-get? products id)
)

(define-read-only (get-product-updates (id uint))
  (map-get? product-updates id)
)

(define-read-only (is-product-registered (hash (buff 32)))
  (is-some (map-get? products-by-hash hash))
)

(define-private (validate-hash (hash (buff 32)))
  (if (> (len hash) u0)
      (ok true)
      (err ERR-INVALID-HASH))
)

(define-private (validate-origin (origin (string-ascii 100)))
  (if (and (> (len origin) u0) (<= (len origin) u100))
      (ok true)
      (err ERR-INVALID-ORIGIN))
)

(define-private (validate-metadata (metadata (string-ascii 256)))
  (if (<= (len metadata) u256)
      (ok true)
      (err ERR-INVALID-METADATA))
)

(define-private (validate-max-quantity (quantity uint))
  (if (> quantity u0)
      (ok true)
      (err ERR-INVALID-MAX-QUANTITY))
)

(define-private (validate-price (price uint))
  (if (> price u0)
      (ok true)
      (err ERR-INVALID-PRICE))
)

(define-private (validate-expiry (expiry uint))
  (if (> expiry u0)
      (ok true)
      (err ERR-INVALID-EXPIRY))
)

(define-private (validate-quality-rate (rate uint))
  (if (<= rate u100)
      (ok true)
      (err ERR-INVALID-QUALITY-RATE))
)

(define-private (validate-approval-threshold (threshold uint))
  (if (and (> threshold u0) (<= threshold u100))
      (ok true)
      (err ERR-INVALID-APPROVAL-THRESHOLD))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-product-type (type (string-ascii 50)))
  (if (or (is-eq type "organic") (is-eq type "manufactured") (is-eq type "raw"))
      (ok true)
      (err ERR-INVALID-PRODUCT-TYPE))
)

(define-private (validate-sustainability-rate (rate uint))
  (if (<= rate u100)
      (ok true)
      (err ERR-INVALID-SUSTAINABILITY-RATE))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u90)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-location (loc (string-ascii 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-ascii 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-min-quantity (min uint))
  (if (> min u0)
      (ok true)
      (err ERR-INVALID-MIN-QUANTITY))
)

(define-private (validate-max-price (max uint))
  (if (> max u0)
      (ok true)
      (err ERR-INVALID-MAX-PRICE))
)

(define-private (validate-batch-size (size uint))
  (if (> size u0)
      (ok true)
      (err ERR-INVALID-BATCH_SIZE))
)

(define-private (validate-supplier (supplier principal))
  (if (not (is-eq supplier 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-INVALID-SUPPLIER))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-products (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-MAX-PRODUCTS-EXCEEDED))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set max-products new-max)
    (ok true)
  )
)

(define-public (set-registration-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set registration-fee new-fee)
    (ok true)
  )
)

(define-public (register-product
  (hash (buff 32))
  (origin (string-ascii 100))
  (metadata (string-ascii 256))
  (product-type (string-ascii 50))
  (sustainability-rate uint)
  (grace-period uint)
  (location (string-ascii 100))
  (currency (string-ascii 20))
  (min-quantity uint)
  (max-price uint)
  (max-quantity uint)
  (price uint)
  (expiry uint)
  (quality-rate uint)
  (approval-threshold uint)
  (batch-size uint)
  (supplier principal)
)
  (let (
        (next-id (var-get next-product-id))
        (current-max (var-get max-products))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-PRODUCTS-EXCEEDED))
    (try! (validate-hash hash))
    (try! (validate-origin origin))
    (try! (validate-metadata metadata))
    (try! (validate-product-type product-type))
    (try! (validate-sustainability-rate sustainability-rate))
    (try! (validate-grace-period grace-period))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (try! (validate-min-quantity min-quantity))
    (try! (validate-max-price max-price))
    (try! (validate-max-quantity max-quantity))
    (try! (validate-price price))
    (try! (validate-expiry expiry))
    (try! (validate-quality-rate quality-rate))
    (try! (validate-approval-threshold approval-threshold))
    (try! (validate-batch-size batch-size))
    (try! (validate-supplier supplier))
    (asserts! (is-none (map-get? products-by-hash hash)) (err ERR-PRODUCT-ALREADY-EXISTS))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get registration-fee) tx-sender authority-recipient))
    )
    (map-set products next-id
      {
        hash: hash,
        producer: tx-sender,
        origin: origin,
        timestamp: block-height,
        metadata: metadata,
        product-type: product-type,
        sustainability-rate: sustainability-rate,
        grace-period: grace-period,
        location: location,
        currency: currency,
        status: true,
        min-quantity: min-quantity,
        max-price: max-price,
        max-quantity: max-quantity,
        price: price,
        expiry: expiry,
        quality-rate: quality-rate,
        approval-threshold: approval-threshold,
        batch-size: batch-size,
        supplier: supplier
      }
    )
    (map-set products-by-hash hash next-id)
    (var-set next-product-id (+ next-id u1))
    (print { event: "product-registered", id: next-id })
    (ok next-id)
  )
)

(define-public (update-product
  (product-id uint)
  (update-hash (buff 32))
  (update-max-quantity uint)
  (update-price uint)
)
  (let ((product (map-get? products product-id)))
    (match product
      p
        (begin
          (asserts! (is-eq (get producer p) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-hash update-hash))
          (try! (validate-max-quantity update-max-quantity))
          (try! (validate-price update-price))
          (let ((existing (map-get? products-by-hash update-hash)))
            (match existing
              existing-id
                (asserts! (is-eq existing-id product-id) (err ERR-PRODUCT-ALREADY-EXISTS))
              (begin true)
            )
          )
          (let ((old-hash (get hash p)))
            (if (is-eq old-hash update-hash)
                (ok true)
                (begin
                  (map-delete products-by-hash old-hash)
                  (map-set products-by-hash update-hash product-id)
                  (ok true)
                )
            )
          )
          (map-set products product-id
            {
              hash: update-hash,
              producer: (get producer p),
              origin: (get origin p),
              timestamp: block-height,
              metadata: (get metadata p),
              product-type: (get product-type p),
              sustainability-rate: (get sustainability-rate p),
              grace-period: (get grace-period p),
              location: (get location p),
              currency: (get currency p),
              status: (get status p),
              min-quantity: (get min-quantity p),
              max-price: (get max-price p),
              max-quantity: update-max-quantity,
              price: update-price,
              expiry: (get expiry p),
              quality-rate: (get quality-rate p),
              approval-threshold: (get approval-threshold p),
              batch-size: (get batch-size p),
              supplier: (get supplier p)
            }
          )
          (map-set product-updates product-id
            {
              update-hash: update-hash,
              update-max-quantity: update-max-quantity,
              update-price: update-price,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "product-updated", id: product-id })
          (ok true)
        )
      (err ERR-PRODUCT-NOT-FOUND)
    )
  )
)

(define-public (get-product-count)
  (ok (var-get next-product-id))
)

(define-public (check-product-existence (hash (buff 32)))
  (ok (is-product-registered hash))
)