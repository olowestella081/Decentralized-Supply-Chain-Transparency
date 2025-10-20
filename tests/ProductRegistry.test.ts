import { describe, it, expect, beforeEach } from "vitest";
import { bufferCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_MAX_QUANTITY = 101;
const ERR_INVALID_PRICE = 102;
const ERR_INVALID_EXPIRY = 103;
const ERR_INVALID_QUALITY_RATE = 104;
const ERR_INVALID_APPROVAL_THRESHOLD = 105;
const ERR_PRODUCT_ALREADY_EXISTS = 106;
const ERR_PRODUCT_NOT_FOUND = 107;
const ERR_INVALID_PRODUCT_TYPE = 115;
const ERR_INVALID_SUSTAINABILITY_RATE = 116;
const ERR_INVALID_GRACE_PERIOD = 117;
const ERR_INVALID_LOCATION = 118;
const ERR_INVALID_CURRENCY = 119;
const ERR_INVALID_MIN_QUANTITY = 110;
const ERR_INVALID_MAX_PRICE = 111;
const ERR_MAX_PRODUCTS_EXCEEDED = 114;
const ERR_INVALID_UPDATE_PARAM = 113;
const ERR_AUTHORITY_NOT_VERIFIED = 109;
const ERR_INVALID_HASH = 121;
const ERR_INVALID_BATCH_SIZE = 124;

interface Product {
  hash: Buffer;
  producer: string;
  origin: string;
  timestamp: number;
  metadata: string;
  productType: string;
  sustainabilityRate: number;
  gracePeriod: number;
  location: string;
  currency: string;
  status: boolean;
  minQuantity: number;
  maxPrice: number;
  maxQuantity: number;
  price: number;
  expiry: number;
  qualityRate: number;
  approvalThreshold: number;
  batchSize: number;
  supplier: string;
}

interface ProductUpdate {
  updateHash: Buffer;
  updateMaxQuantity: number;
  updatePrice: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class ProductRegistryMock {
  state: {
    nextProductId: number;
    maxProducts: number;
    registrationFee: number;
    authorityContract: string | null;
    products: Map<number, Product>;
    productUpdates: Map<number, ProductUpdate>;
    productsByHash: Map<string, number>;
  } = {
    nextProductId: 0,
    maxProducts: 10000,
    registrationFee: 500,
    authorityContract: null,
    products: new Map(),
    productUpdates: new Map(),
    productsByHash: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextProductId: 0,
      maxProducts: 10000,
      registrationFee: 500,
      authorityContract: null,
      products: new Map(),
      productUpdates: new Map(),
      productsByHash: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
  }

  isVerifiedAuthority(principal: string): Result<boolean> {
    return { ok: true, value: this.authorities.has(principal) };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  registerProduct(
    hash: Buffer,
    origin: string,
    metadata: string,
    productType: string,
    sustainabilityRate: number,
    gracePeriod: number,
    location: string,
    currency: string,
    minQuantity: number,
    maxPrice: number,
    maxQuantity: number,
    price: number,
    expiry: number,
    qualityRate: number,
    approvalThreshold: number,
    batchSize: number,
    supplier: string
  ): Result<number> {
    if (this.state.nextProductId >= this.state.maxProducts) return { ok: false, value: ERR_MAX_PRODUCTS_EXCEEDED };
    if (hash.length === 0) return { ok: false, value: ERR_INVALID_HASH };
    if (!origin || origin.length > 100) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    if (metadata.length > 256) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    if (maxQuantity <= 0) return { ok: false, value: ERR_INVALID_MAX_QUANTITY };
    if (price <= 0) return { ok: false, value: ERR_INVALID_PRICE };
    if (expiry <= 0) return { ok: false, value: ERR_INVALID_EXPIRY };
    if (qualityRate > 100) return { ok: false, value: ERR_INVALID_QUALITY_RATE };
    if (approvalThreshold <= 0 || approvalThreshold > 100) return { ok: false, value: ERR_INVALID_APPROVAL_THRESHOLD };
    if (!["organic", "manufactured", "raw"].includes(productType)) return { ok: false, value: ERR_INVALID_PRODUCT_TYPE };
    if (sustainabilityRate > 100) return { ok: false, value: ERR_INVALID_SUSTAINABILITY_RATE };
    if (gracePeriod > 90) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (minQuantity <= 0) return { ok: false, value: ERR_INVALID_MIN_QUANTITY };
    if (maxPrice <= 0) return { ok: false, value: ERR_INVALID_MAX_PRICE };
    if (batchSize <= 0) return { ok: false, value: ERR_INVALID_BATCH_SIZE };
    if (!this.isVerifiedAuthority(this.caller).value) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.productsByHash.has(hash.toString('hex'))) return { ok: false, value: ERR_PRODUCT_ALREADY_EXISTS };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.state.authorityContract });

    const id = this.state.nextProductId;
    const product: Product = {
      hash,
      producer: this.caller,
      origin,
      timestamp: this.blockHeight,
      metadata,
      productType,
      sustainabilityRate,
      gracePeriod,
      location,
      currency,
      status: true,
      minQuantity,
      maxPrice,
      maxQuantity,
      price,
      expiry,
      qualityRate,
      approvalThreshold,
      batchSize,
      supplier,
    };
    this.state.products.set(id, product);
    this.state.productsByHash.set(hash.toString('hex'), id);
    this.state.nextProductId++;
    return { ok: true, value: id };
  }

  getProduct(id: number): Product | null {
    return this.state.products.get(id) || null;
  }

  updateProduct(id: number, updateHash: Buffer, updateMaxQuantity: number, updatePrice: number): Result<boolean> {
    const product = this.state.products.get(id);
    if (!product) return { ok: false, value: false };
    if (product.producer !== this.caller) return { ok: false, value: false };
    if (updateHash.length === 0) return { ok: false, value: ERR_INVALID_HASH };
    if (updateMaxQuantity <= 0) return { ok: false, value: false };
    if (updatePrice <= 0) return { ok: false, value: false };
    if (this.state.productsByHash.has(updateHash.toString('hex')) && this.state.productsByHash.get(updateHash.toString('hex')) !== id) {
      return { ok: false, value: false };
    }

    const updated: Product = {
      ...product,
      hash: updateHash,
      maxQuantity: updateMaxQuantity,
      price: updatePrice,
      timestamp: this.blockHeight,
    };
    this.state.products.set(id, updated);
    this.state.productsByHash.delete(product.hash.toString('hex'));
    this.state.productsByHash.set(updateHash.toString('hex'), id);
    this.state.productUpdates.set(id, {
      updateHash,
      updateMaxQuantity,
      updatePrice,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getProductCount(): Result<number> {
    return { ok: true, value: this.state.nextProductId };
  }

  checkProductExistence(hash: Buffer): Result<boolean> {
    return { ok: true, value: this.state.productsByHash.has(hash.toString('hex')) };
  }
}

describe("ProductRegistry", () => {
  let contract: ProductRegistryMock;

  beforeEach(() => {
    contract = new ProductRegistryMock();
    contract.reset();
  });

  it("registers a product successfully", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("abc123");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const product = contract.getProduct(0);
    expect(product?.hash.toString('hex')).toBe(hash.toString('hex'));
    expect(product?.origin).toBe("OriginX");
    expect(product?.metadata).toBe("Meta data");
    expect(product?.productType).toBe("organic");
    expect(product?.sustainabilityRate).toBe(80);
    expect(product?.gracePeriod).toBe(30);
    expect(product?.location).toBe("LocationY");
    expect(product?.currency).toBe("STX");
    expect(product?.minQuantity).toBe(10);
    expect(product?.maxPrice).toBe(1000);
    expect(product?.maxQuantity).toBe(500);
    expect(product?.price).toBe(200);
    expect(product?.expiry).toBe(365);
    expect(product?.qualityRate).toBe(90);
    expect(product?.approvalThreshold).toBe(70);
    expect(product?.batchSize).toBe(100);
    expect(product?.supplier).toBe("ST3SUPPLIER");
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate product hashes", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("abc123");
    contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    const result = contract.registerProduct(
      hash,
      "OriginZ",
      "New meta",
      "manufactured",
      90,
      45,
      "LocationZ",
      "USD",
      20,
      2000,
      1000,
      400,
      730,
      95,
      80,
      200,
      "ST4SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PRODUCT_ALREADY_EXISTS);
  });

  it("rejects non-authorized caller", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.caller = "ST2FAKE";
    contract.authorities = new Set();
  const hash = Buffer.from("def456");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects product registration without authority contract", () => {
  const hash = Buffer.from("ghi789");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid max quantity", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("jkl012");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      0,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MAX_QUANTITY);
  });

  it("rejects invalid price", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("mno345");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      0,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PRICE);
  });

  it("rejects invalid product type", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("pqr678");
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "invalid",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PRODUCT_TYPE);
  });

  it("updates a product successfully", () => {
    contract.setAuthorityContract("ST2TEST");
  const oldHash = Buffer.from("stu901");
    contract.registerProduct(
      oldHash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
  const newHash = Buffer.from("vwx234");
    const result = contract.updateProduct(0, newHash, 600, 250);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const product = contract.getProduct(0);
    expect(product?.hash.toString('hex')).toBe(newHash.toString('hex'));
    expect(product?.maxQuantity).toBe(600);
    expect(product?.price).toBe(250);
    const update = contract.state.productUpdates.get(0);
    expect(update?.updateHash.toString('hex')).toBe(newHash.toString('hex'));
    expect(update?.updateMaxQuantity).toBe(600);
    expect(update?.updatePrice).toBe(250);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent product", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("yza567");
    const result = contract.updateProduct(99, hash, 600, 250);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-producer", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("bcd890");
    contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    contract.caller = "ST3FAKE";
  const newHash = Buffer.from("efg123");
    const result = contract.updateProduct(0, newHash, 600, 250);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets registration fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.registrationFee).toBe(1000);
  const hash = Buffer.from("hij456");
    contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(contract.stxTransfers).toEqual([{ amount: 1000, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects registration fee change without authority contract", () => {
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct product count", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash1 = Buffer.from("klm789");
    contract.registerProduct(
      hash1,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
  const hash2 = Buffer.from("nop012");
    contract.registerProduct(
      hash2,
      "OriginZ",
      "New meta",
      "manufactured",
      90,
      45,
      "LocationZ",
      "USD",
      20,
      2000,
      1000,
      400,
      730,
      95,
      80,
      200,
      "ST4SUPPLIER"
    );
    const result = contract.getProductCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks product existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
  const hash = Buffer.from("qrs345");
    contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    const result = contract.checkProductExistence(hash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  const nonExistentHash = Buffer.from("tuv678");
    const result2 = contract.checkProductExistence(nonExistentHash);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("rejects product registration with empty hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(0);
    const result = contract.registerProduct(
      hash,
      "OriginX",
      "Meta data",
      "organic",
      80,
      30,
      "LocationY",
      "STX",
      10,
      1000,
      500,
      200,
      365,
      90,
      70,
      100,
      "ST3SUPPLIER"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});