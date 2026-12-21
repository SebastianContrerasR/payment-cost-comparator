import datetime as dt
import json
import sys
from pathlib import Path

from curl_cffi import requests

VISA_URL = "https://www.visa.co.in/cmsapi/fx/rates"
MASTERCARD_URL = "https://www.mastercard.com/marketingservices/public/mccom-services/currency-conversions/conversion-rates"
VISA_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://www.visa.co.in/support/consumer/travel-support/exchange-rate-calculator.html",
}
MASTERCARD_HEADERS = {
    "Accept": "*/*",
    "Referer": "https://www.mastercard.com/in/en/personal/get-support/currency-exchange-rate-converter.html",
}
OUTPUT_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("public/network-rates.json")


def visa_rate(session, day):
    formatted = day.strftime("%m/%d/%Y")
    response = session.get(
        VISA_URL,
        headers=VISA_HEADERS,
        params={
            "amount": "1000",
            "fee": "0",
            "utcConvertedDate": formatted,
            "exchangedate": formatted,
            "fromCurr": "USD",
            "toCurr": "JPY",
        },
        timeout=30,
    )
    if response.status_code != 200:
        raise RuntimeError(f"HTTP {response.status_code}")
    payload = response.json()
    if payload.get("status") != "success":
        raise RuntimeError(f"status={payload.get('status')}")
    return float(payload["originalValues"]["fxRateVisa"])


def mastercard_rate(session, day):
    response = session.get(
        MASTERCARD_URL,
        headers=MASTERCARD_HEADERS,
        params={
            "exchange_date": day.strftime("%Y-%m-%d"),
            "transaction_currency": "JPY",
            "cardholder_billing_currency": "USD",
            "bank_fee": "0",
            "transaction_amount": "1000",
        },
        timeout=30,
    )
    if response.status_code != 200:
        raise RuntimeError(f"HTTP {response.status_code}")
    payload = response.json()
    data = payload.get("data") or {}
    if data.get("errorCode"):
        raise RuntimeError(f"errorCode={data.get('errorCode')}")
    return float(data["conversionRate"])


def latest_rate(session, fetch_rate, label, errors):
    day = dt.date.today()
    for _ in range(9):
        try:
            usd_per_jpy = fetch_rate(session, day)
            return {
                "date": day.isoformat(),
                "usdPerJpy": usd_per_jpy,
                "jpyPerUsd": 1 / usd_per_jpy,
            }
        except Exception as error:
            print(f"{label} {day.isoformat()}: {error}")
            day -= dt.timedelta(days=1)
    errors.append(f"{label}: sin tasa en los últimos 9 días")
    return None


def main():
    session = requests.Session(impersonate="chrome")
    errors = []
    rates = {}
    visa = latest_rate(session, visa_rate, "visa", errors)
    if visa is not None:
        rates["visa"] = visa
    mastercard = latest_rate(session, mastercard_rate, "mastercard", errors)
    if mastercard is not None:
        rates["mastercard"] = mastercard
    if not rates:
        print("No se obtuvo ninguna tasa; no se escribe el snapshot")
        sys.exit(1)
    snapshot = {
        "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "spendCurrency": "JPY",
        "billingCurrency": "USD",
        "rates": rates,
        "errors": errors,
    }
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(snapshot, indent=2) + "\n")
    print(json.dumps(snapshot, indent=2))


if __name__ == "__main__":
    main()
